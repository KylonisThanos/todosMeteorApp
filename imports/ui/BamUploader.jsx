// /imports/ui/BamUploader.jsx
// ta arxeia pane .meteor/local/build/programs/server/assets/app/uploads/bam
import React, { useState } from "react";
import { BamCollection } from "/imports/api/BamCollection"; 

export default function BamUploader() {
  const [fileName, setFileName] = useState("");
  const [progress, setProgress] = useState(0);

  const handleChange = (e) => {
    const file = e.currentTarget.files?.[0];
    if (!file) return;
    setFileName(file.name);
    console.log("Selected file:", file.name);

    BamCollection.insert(
      {
        file,
        onBeforeUpload(fileData) {
          // Check extension
          const isBam = fileData.extension?.toLowerCase() === "txt";
          // edw to allaksa evala txt gia na testarw tin python sto server side

          if (!isBam) {
            setFileName("no file selected");
            console.log("no file selected");
            
            //edw an den exei paei to arxeio sto server isws na ksanakalesoume tin usestate kai naksanaallaksoyme to name
            return false; // Cancel upload         // nai afto ginetai, to onoma allazei alla to arxeio den paei sto server
          }

          return true; 
        },

        onProgress(currentProgress) {

          
          setProgress(Math.round(currentProgress));
            console.log("file progress" , progress)

        },

        onUploaded(error, fileObj) {
          if (error) {
            console.error("Upload error:", error);
          } else {
            console.log("Upload complete. File ID:", fileObj._id);
          }
        },
      }
    );
  };

  return (
    <div>
        <input
          id="fileInput"
          type="file"
          onChange={handleChange}
        />        
        {fileName && <div>Selected: {fileName}</div>}
        {progress > 0 && progress < 100 && (
          <div>
            Uploading: {progress}%
            <progress value={progress} max="100" />
          </div>
      )}
      {progress === 100 && <div>Upload complete!</div>}

    </div>
  );
}
