import {createDeveloperArtifact, storeArtifact} from '../tool-engines/workflow-studio.mjs';

export function artifactQuery(project,artifact) {
  return new URLSearchParams({project,artifact}).toString();
}

export function getRef(params,workspace) {
  const project=workspace.projects.find(p=>p.id===params.get('project'));
  const artifact=project?.artifacts.find(a=>a.id===params.get('artifact'));
  if (params.has('artifact')&&!artifact) throw Error('The referenced artifact is unavailable in this browser.');
  return {project,artifact};
}

export function putDeveloperArtifact(type,name,payload,project,related,sources) {
  return storeArtifact(createDeveloperArtifact(type,name,payload,{related,sources}),project);
}
