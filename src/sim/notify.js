import { $ } from '../core/dom.js';
import { runtime, ui } from './state.js';

export function toast(t) {
  $('toast').textContent = t;
  $('toast').style.opacity = 1;
  ui.toastUntil = runtime.simTime + 2.6;
}
