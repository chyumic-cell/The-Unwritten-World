// The list of sagas, kept apart from the saga engine so books can be registered without loading the whole game first.
export const SAGAS      =[];
export function addSagas(list      ){for(const x of list)if(!SAGAS.some(y=>y.id===x.id))SAGAS.push(x);}
export const sagaList=()=>SAGAS;
