// Every book of sagas, registered with the saga engine.
import {addSagas} from './sagastore.js';import {SAGAS1} from './sagas1.js';import {SAGAS2} from './sagas2.js';
addSagas(SAGAS1);addSagas(SAGAS2);
export const SAGA_BOOKS=1;
