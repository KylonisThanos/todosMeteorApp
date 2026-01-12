// /imports/ui/BamUploader.jsx
// ta arxeia pane .meteor/local/build/programs/server/assets/app/uploads/bam
// anevasa kai to pol2_nouv.bai στο ίδιο directory uploads/bam

import React, { useState } from "react";
import { Meteor } from "meteor/meteor";
import { BamCollection } from "/imports/api/BamCollection";

export default function BamUploader() {
  const [fileName, setFileName] = useState("");
  const [progress, setProgress] = useState(0);
  const [indexStatus, setIndexStatus] = useState("idle"); 
  const [indexMsg, setIndexMsg] = useState("");

  const handleChange = (e) => {
    const file = e.currentTarget.files?.[0];
    if (!file) return;

    setFileName(file.name);
    setProgress(0);
    setIndexStatus("idle");
    setIndexMsg("");

    BamCollection.insert({
      file,

      onBeforeUpload(fileData) {
        const isBam = fileData.extension?.toLowerCase() === "bam";
        if (!isBam) {
          setFileName("no file selected");
          return false;
        }
        return true;
      },

      onProgress(currentProgress) {
        setProgress(Math.round(currentProgress));
      },

      onUploaded: async (error, fileObj) => {
        if (error) {
          console.error("Upload error:", error);
          setIndexStatus("error");
          setIndexMsg(String(error?.message || error));
          return;
        }

        try {
          setIndexStatus("running");
          setIndexMsg("Indexing...");

          const res = await Meteor.callAsync("bam.index", fileObj._id);

          setIndexStatus("done");
          setIndexMsg(`Indexed: ${res?.baiAbs || ""}`);
          console.log("Indexing OK:", res);
        } catch (err) {
          console.error("Indexing error:", err);
          setIndexStatus("error");
          setIndexMsg(String(err?.reason || err?.message || err));
        }
      },
    });
  };

  return (
    <div>
      <input id="fileInput" type="file" onChange={handleChange} />

      {fileName && <div>Selected: {fileName}</div>}

      {progress > 0 && progress < 100 && (
        <div>
          Uploading: {progress}%
          <progress value={progress} max="100" />
        </div>
      )}

      {progress === 100 && <div>Upload complete</div>}

      {indexStatus === "running" && <div>Indexing...</div>}
      {indexStatus === "done" && <div>{indexMsg}</div>}
      {indexStatus === "error" && <div>Index failed: {indexMsg}</div>}
    </div>
  );
}


