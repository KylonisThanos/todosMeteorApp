// edw tha exoume tis methodous pou uparxoun sto server side
// gia na trexoume tin python

import { Meteor } from "meteor/meteor";
import { execFile } from "node:child_process";
import path from "node:path";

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
});

