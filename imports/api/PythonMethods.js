// /imports/api/PythonMethods.js
// edw tha exoume tis methodous pou uparxoun sto server side
// gia na trexoume tin python

import { Meteor, Assets } from "meteor/meteor";
import { execFile } from "node:child_process";
import path from "node:path";
import { check } from "meteor/check";
import fs from "node:fs";
import { BamCollection } from "/imports/api/BamCollection";

Meteor.methods({
  async runCountC() {
    return new Promise((resolve, reject) => {
      const scriptPath = Assets.absoluteFilePath("scripts/countC.py");

      const buildRoot = process.cwd();
      const targetAbs = path.resolve(buildRoot, "assets/app/uploads/bam");

      console.log(">>> scriptPath =", scriptPath);
      console.log(">>> targetPath =", targetAbs);

      execFile("python3", [scriptPath, targetAbs], (error, stdout, stderr) => {
        if (error) {
          console.error("Python error:", stderr || error);
          reject(new Meteor.Error("python-failed", stderr || error.message));
          return;
        }
        resolve(String(stdout).trim());
      });
    });
  },

  async runFullPipeline() {
    return new Promise((resolve, reject) => {
      const scriptPath = Assets.absoluteFilePath("scripts/5_full_pipeline.py");

      const buildRoot = process.cwd();
      const targetAbs = path.resolve(buildRoot, "assets/app/uploads/bam");

      console.log(">>> scriptPath =", scriptPath);
      console.log(">>> targetPath =", targetAbs);

      execFile("python3", [scriptPath, targetAbs], (error, stdout, stderr) => {
        if (error) {
          console.error("Python error:", stderr || error);
          reject(new Meteor.Error("python-failed", stderr || error.message));
          return;
        }
        resolve(String(stdout).trim());
      });
    });
  },

  "bam.index": async function (fileId) {
    check(fileId, String);

    const doc = await BamCollection.findOneAsync(fileId);
    if (!doc) throw new Meteor.Error("not-found", "BAM not found");

    const rel = doc?.versions?.original?.path || doc?.path;
    if (!rel) throw new Meteor.Error("no-path", "No path for BAM");

    // NOTE: αυτό το version κρατάει το path resolution απλό
    const bamAbs = path.resolve(rel);

    if (!fs.existsSync(bamAbs)) {
      throw new Meteor.Error("missing-file", `Missing: ${bamAbs}`);
    }

    const bai1 = `${bamAbs}.bai`;                  // <id>.bam.bai
    const bai2 = bamAbs.replace(/\.bam$/i, ".bai"); // <id>.bai

    if (fs.existsSync(bai1) || fs.existsSync(bai2)) {
      return {
        ok: true,
        message: "already indexed",
        bamAbs,
        baiAbs: fs.existsSync(bai1) ? bai1 : bai2,
      };
    }

    const execFileSync = Meteor.wrapAsync(execFile);
    try {
      execFileSync("samtools", ["index", bamAbs]);
    } catch (e) {
      if (e?.code === "ENOENT") {
        throw new Meteor.Error("samtools-missing", "samtools not found on server PATH");
      }
      throw new Meteor.Error("index-failed", e?.message || String(e));
    }

    //edw exoume provlima alla as to doume kapoia alli stigmi !!!
    //if (!fs.existsSync(bai1) && !fs.existsSync(bai2)) {
    //  throw new Meteor.Error("index-failed", "No .bai produced");
    //}

    return {
      ok: true,
      message: "indexed",
      bamAbs,
      baiAbs: fs.existsSync(bai1) ? bai1 : bai2,
    };
  },
});


