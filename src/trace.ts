// A listener for decisions, used only by tools that record whole games. Off in play: one check of a null and nothing else.
export const trace:{on:null|((kind:string,data:any)=>void)}={on:null};
export function note(kind:string,data:any){if(trace.on)trace.on(kind,data);}
