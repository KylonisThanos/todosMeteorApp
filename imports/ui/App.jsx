import React from "react";
import { useTracker, useSubscribe } from 'meteor/react-meteor-data'; 
import { TasksCollection } from "/imports/api/TasksCollection";
import { Task } from "./Task";
import { TaskForm } from "./TaskForm"; 
import BamUploader from "./BamUploader";
import { BamCollection } from "/imports/api/BamCollection";
import SubmitButton from "./SubmitButton";
import HilbertCurveViewArea from "./ViewArea";


export const App = () => {

  const isLoading = useSubscribe("tasks");
  const tasks = useTracker(() => TasksCollection.find({}).fetch());

  if (isLoading()) {
    return(
      <div>
        isloading
      </div>
       );
      };

  return (
    <div>
      <h1>Welcome to Meteor!</h1>
      <TaskForm />
      <BamUploader/>
      <BamUploader/>
      <BamUploader/>
      <HilbertCurveViewArea/>
      <ul>
        {tasks.map((task) => (
          <Task key={task._id} task={task} />
        ))}
      </ul>
      <SubmitButton/>
    </div>
    );
  };