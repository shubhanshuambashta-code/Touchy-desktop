import { Folder, AudioLines, Globe, Terminal, Lightbulb, Volume2, LockKeyhole, Play } from 'lucide-react';

export const routines = [
  { name: 'Find my files', group: 'Workspace', icon: Folder, prompt: 'Find my project notes', detail: 'Search your workspace and surface the files you need.', steps: ['Read the search request', 'Search the example workspace', 'Found 3 project notes'] },
  { name: 'Play something good', group: 'Media', icon: AudioLines, prompt: 'Open Spotify and play Midnight City', detail: 'Bring up Spotify, find a track, and settle into your flow.', steps: ['Locate Spotify in the desktop', 'Search for Midnight City', 'Preview playback is ready'] },
  { name: 'Search the web', group: 'Workspace', icon: Globe, prompt: 'Research keyboard shortcuts', detail: 'Find useful sources and bring the answer back to you.', steps: ['Identify the research topic', 'Prepare the browser search', 'Collect example sources'] },
  { name: 'Run a script', group: 'System', icon: Terminal, prompt: 'Prepare my development workspace', detail: 'Let a repeatable workflow take care of the setup.', steps: ['Read the workspace routine', 'Plan terminal actions', 'Show the plan for review'] },
  { name: 'Set the mood', group: 'System', icon: Lightbulb, prompt: 'Set my workspace lighting to white', detail: 'Control a configured ESP32 light without breaking focus.', steps: ['Check the example light', 'Choose the white preset', 'Workspace preview updated'] },
  { name: 'Quiet, please', group: 'Media', icon: Volume2, prompt: 'Mute system audio', detail: 'A little less noise. A little more concentration.', steps: ['Find the volume control', 'Prepare the mute action', 'Example audio is muted'] },
  { name: 'Lock it up', group: 'System', icon: LockKeyhole, prompt: 'Lock my workstation', detail: 'Finish your session and secure your workstation.', steps: ['Read the lock request', 'Identify the OS lock action', 'Ready for desktop execution'] },
  { name: 'Export my video', group: 'Workspace', icon: Play, prompt: 'Help me export this video', detail: 'Get screen-aware guidance through a creative workflow.', steps: ['Identify the export dialog', 'Review the output settings', 'Highlight the export control'] },
];

export function matchRecipe(query: string): number | null {
 const text=query.trim().toLowerCase();
 if(!text)return null;
 const exact=routines.findIndex(r=>r.prompt.toLowerCase()===text||r.name.toLowerCase()===text);
 if(exact>=0)return exact;
 const rules=[[/file|folder|note|document/,0],[/spotify|music|song|track|play/,1],[/web|research|browser|search/,2],[/script|terminal|development|workspace/,3],[/light|mood|bright/,4],[/mute|audio|volume|quiet/,5],[/lock|secure/,6],[/video|export|render/,7]] as const;
 return rules.find(([pattern])=>pattern.test(text))?.[1]??null;
}
