
(() => {
    'use strict';/*@MARK ww:start*/
    const $ = id => document.getElementById(id), canvas = $('game'), gl = canvas.getContext('webgl2', { alpha: true, antialias: true, powerPreference: 'high-performance' });
    if (!gl) {
        $('intro').innerHTML = '<div class="panel">WebGL 2 ist in diesem Browser nicht verfügbar. Öffne die Datei in einem aktuellen Chrome oder Firefox.</div>';
        return;
    }
