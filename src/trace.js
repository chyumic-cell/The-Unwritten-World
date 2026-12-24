// A listener for decisions, used only by tools that record whole games. Off in play: one check of a null and nothing else.
export const trace                                         ={on:null};
export function note(kind       ,data    ){if(trace.on)trace.on(kind,data);}
