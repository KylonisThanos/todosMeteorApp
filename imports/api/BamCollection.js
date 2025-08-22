import { FilesCollection } from 'meteor/ostrio:files';

export const BamCollection = new FilesCollection({
    collectionName: "bam",
    allowClientCode: false,
});