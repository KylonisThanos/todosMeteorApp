import { Meteor } from "meteor/meteor";
import { TasksCollection } from "/imports/api/TasksCollection";
import "../imports/api/TasksPublications";
import "../imports/api/tasksMethods";
import '/imports/api/BamCollection';
import "../imports/api/PythonMethods";


const insertTask = (taskText) =>
  TasksCollection.insertAsync({ text: taskText });

Meteor.startup(async () => {
  if ((await TasksCollection.find().countAsync()) === 0) {
    [
      "First Task",
      "Second Task",
      "Third Task",
      "Fourth Task",
      "Fifth Task",
      "Sixth Task",
      "Seventh Task",
    ].forEach(insertTask);
  }
   // na doume posa tasks exoume "I20250804-00:55:24.549(0)? Number of tasks after insertion: 7"
    setTimeout(async () => {
      const finalCount = await TasksCollection.find().countAsync();
      console.log("Number of tasks after insertion:", finalCount);
    }, 500);
});