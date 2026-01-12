import numpy as np
import pysam
import json

def compute_mean_coverage_bins(
    bam_path: str,
    reference: str,
    bin_size: int,
    start: int | None = None,
    end: int | None = None,
):
    with pysam.AlignmentFile(bam_path, "rb") as bam:
        chr_len = bam.get_reference_length(reference)

        if start is None:
            start = 0
        if end is None:
            end = chr_len

        if not (0 <= start < end <= chr_len):
            raise ValueError(f"Invalid region: {reference}:{start}-{end} (chr_len={chr_len})")

        region_len = end - start
        num_bins = (region_len + bin_size - 1) // bin_size  # ceil

        sum_cov = np.zeros(num_bins, dtype=np.int64)

        for col in bam.pileup(
            reference,
            start,
            end,
            truncate=True,
            stepper="all",
            min_base_quality=0
        ):
            pos = col.reference_pos  # 0-based
            if pos < start or pos >= end:
                continue

            local_pos = pos - start
            b = local_pos // bin_size
            sum_cov[b] += col.n

        mean_cov = np.zeros(num_bins, dtype=np.float32)
        for b in range(num_bins):
            bin_start = start + b * bin_size
            bin_end = min(bin_start + bin_size, end)
            bin_len = bin_end - bin_start
            mean_cov[b] = float(sum_cov[b]) / float(bin_len)

        meta = {
            "bam_path": bam_path,
            "reference": reference,
            "chr_len": chr_len,
            "start": start,
            "end": end,
            "bin_size": bin_size,
            "num_bins": int(num_bins),
        }

        return mean_cov, meta

def next_power_of_two_side_for_len(L: int) -> int:
    side = 1
    while side * side < L:
        side <<= 1
    return max(2, side)


def hindex2xy(hindex: int, N: int) -> tuple[int, int]:
    positions = [(0, 0), (0, 1), (1, 1), (1, 0)]
    last2 = hindex & 3
    x, y = positions[last2]
    hindex >>= 2

    n = 4
    while n <= N:
        n2 = n // 2
        q = hindex & 3

        if q == 0:
            x, y = y, x
        elif q == 1:
            y = y + n2
        elif q == 2:
            x, y = x + n2, y + n2
        else:
            y, x = (n2 - 1) - x, (n2 - 1) - y
            x = x + n2

        hindex >>= 2
        n <<= 1

    return x, y


def bins_to_hilbert_points(mean_cov: np.ndarray, meta: dict) -> dict:
    num_bins = int(meta["num_bins"])
    bin_size = int(meta["bin_size"])
    start = int(meta["start"])
    end = int(meta["end"])

    N = next_power_of_two_side_for_len(num_bins)

    data = {
        "meta": {
            **meta,
            "hilbert_size": int(N),
        },
        "points": []
    }

    for bin_index in range(num_bins):
        x, y = hindex2xy(bin_index, N)

        genomic_start = start + bin_index * bin_size
        genomic_end = min(genomic_start + bin_size, end)

        data["points"].append({
            "x": int(x),
            "y": int(y),
            "bin_index": int(bin_index),
            "genomic_start": int(genomic_start),
            "genomic_end": int(genomic_end),
            "mean_coverage": float(mean_cov[bin_index]),
        })

    return data

def points_to_tiles(points_data: dict, tile_size: int = 32) -> dict:
    meta = points_data["meta"]
    points = points_data["points"]

    N = int(meta["hilbert_size"])
    if N % tile_size != 0:
        raise ValueError(f"hilbert_size {N} must be divisible by tile_size {tile_size}")

    tiles_per_axis = N // tile_size
    tile_map: dict[str, list] = {}

    for p in points:
        x = int(p["x"])
        y = int(p["y"])

        tileX = x // tile_size
        tileY = y // tile_size

        key = f"{tileX}:{tileY}"
        tile_map.setdefault(key, []).append(p)

    tiles = []
    for key, pts in tile_map.items():
        tx, ty = key.split(":")
        tiles.append({
            "tileX": int(tx),
            "tileY": int(ty),
            "points": pts
        })

    tiles.sort(key=lambda t: (t["tileY"], t["tileX"]))

    out = {
        "meta": {
            **meta,
            "tile_size": int(tile_size),
            "tiles_per_axis": int(tiles_per_axis),
            "num_tiles_present": int(len(tiles))
        },
        "tiles": tiles
    }
    return out


def tiles_to_jsonl(
    tiles_data: dict,
    out_jsonl: str,
    bam_id: str,
    collection_name: str = "hilbertTiles"
) -> None:
    meta = tiles_data["meta"]
    tiles = tiles_data["tiles"]

    reference = meta["reference"]
    bin_size = int(meta["bin_size"])
    hilbert_size = int(meta["hilbert_size"])
    tile_size = int(meta["tile_size"])

    with open(out_jsonl, "w") as out:
        for t in tiles:
            doc = {
                "bamId": bam_id,
                "reference": reference,
                "binSize": bin_size,
                "hilbertSize": hilbert_size,
                "tileSize": tile_size,
                "tileX": int(t["tileX"]),
                "tileY": int(t["tileY"]),
                "points": [
                    {
                        "x": int(p["x"]),
                        "y": int(p["y"]),
                        "binIndex": int(p["bin_index"]),
                        "genomicStart": int(p["genomic_start"]),
                        "genomicEnd": int(p["genomic_end"]),
                        "meanCoverage": float(p["mean_coverage"]),
                    }
                    for p in t["points"]
                ],
                "source": {
                    "collection": collection_name
                }
            }
            out.write(json.dumps(doc) + "\n")

def run_full_pipeline(
    bam_path: str,
    bam_id: str,
    reference: str = "chr2",
    bin_size: int = 10_000,
    tile_size: int = 32,
    start: int | None = None,
    end: int | None = None,
    out_points_json: str = "chr2_10kb_hilbert_points.json",
    out_tiles_json: str = "chr2_10kb_hilbert_tiles.json",
    out_jsonl: str = "hilbertTiles_chr2_10kb_32.jsonl",
    collection_name: str = "hilbertTiles",
):
    mean_cov, meta = compute_mean_coverage_bins(
        bam_path=bam_path,
        reference=reference,
        bin_size=bin_size,
        start=start,
        end=end
    )

    points_data = bins_to_hilbert_points(mean_cov, meta)
    with open(out_points_json, "w") as f:
        json.dump(points_data, f)

    tiles_data = points_to_tiles(points_data, tile_size=tile_size)
    with open(out_tiles_json, "w") as f:
        json.dump(tiles_data, f)

    tiles_to_jsonl(
        tiles_data=tiles_data,
        out_jsonl=out_jsonl,
        bam_id=bam_id,
        collection_name=collection_name
    )

    summary = {
        "bamId": bam_id,
        "reference": reference,
        "binSize": bin_size,
        "tileSize": tile_size,
        "hilbertSize": int(tiles_data["meta"]["hilbert_size"]),
        "numBins": int(tiles_data["meta"]["num_bins"]),
        "numTilesPresent": int(tiles_data["meta"]["num_tiles_present"]),
        "out_points_json": out_points_json,
        "out_tiles_json": out_tiles_json,
        "out_jsonl": out_jsonl,
    }
    return summary


if __name__ == "__main__":
    
    bam_path = "pol2_nouv.bam"
    bam_id = "pol2_nouv"
    reference = "chr2"
    bin_size = 10_000
    tile_size = 32

    summary = run_full_pipeline(
        bam_path=bam_path,
        bam_id=bam_id,
        reference=reference,
        bin_size=bin_size,
        tile_size=tile_size,
        start=None,
        end=None,
        out_points_json="chr2_10kb_hilbert_points.json",
        out_tiles_json="chr2_10kb_hilbert_tiles.json",
        out_jsonl="hilbertTiles_chr2_10kb_32.jsonl",
        collection_name="hilbertTiles"
    )

    print(json.dumps(summary, indent=2))
