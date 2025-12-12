const mongoose = require('mongoose');
const Schema = mongoose.Schema;

const ProjectSchema = new Schema({
  title: { type: String, default: 'Untitled Project' },
  owner: { type: Schema.Types.ObjectId, ref: 'User' },
  content: { type: Object, default: {} } // store canvas state, items, etc.
}, { timestamps: true });

module.exports = mongoose.model('Project', ProjectSchema);
