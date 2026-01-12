import React from "react";
import { Meteor } from "meteor/meteor";

export default function SubmitButton() {

    const handleSubmit = async () => {

    console.log("Job submitted!");
    
    try {
    
      const targetPath = '.meteor/local/build/programs/server/assets/app/uploads/bam'; 
      const result = await Meteor.callAsync('runFullPipeline', targetPath);
      console.log("Count from Python:", result);
    } catch (err) {
      console.error("Error running Python script:", err);
    }

};

    return (
        <button type="button" onClick={handleSubmit}>
            Submit Job
        </button>
    );
}
