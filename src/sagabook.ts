// Every book of sagas, registered with the saga engine.
import {addSagas} from './sagastore.ts';import {SAGAS1} from './sagas1.ts';import {SAGAS2} from './sagas2.ts';
addSagas(SAGAS1);addSagas(SAGAS2);
export const SAGA_BOOKS=1;
