    // -----------------------------------------------------------------------------
    // 01 / CONFIGURATION — V0.2 tuning
    // -----------------------------------------------------------------------------
    const CONFIG = Object.freeze({
        world: Object.freeze({ seed: 71238, min: -200, max: 200, ceiling: 94, terrainExtent: 110, terrainStep: 3, chunkSize: 36, outerExtent: 218 }),
        owl: Object.freeze({ scale:.60, radius:.16 }),
        collision: Object.freeze({ groundClearance: .52, maxStep: .18, cooldown: 2, clearanceLookAhead: 3.2 }),
        flight: Object.freeze({ cruiseSpeed: 9.5, boostSpeed: 17, maxSpeed: 25, minSpeed: 4, takeoffSpeed: 6, turnRate: 1.48, pitchLimit: .72, pitchResponse: 3.6, bankResponse: 4.5, bankLimit: .57, landingRange: 16 }),
        walking: Object.freeze({offset:.34,speed:1.55,backSpeed:.95,turn:2.65,stepHeight:.27,landingGap:1.15,landingSpeed:13.0,landingDelay:.36}),
        camera: Object.freeze({ flightDistance: 7.1, perchDistance: 5.7, flightHeight: 2.9, perchHeight: 2.2, groundClearance: 1.0, response: 7, collisionSamples: 32, far: 520, near: .12, fovLandscape: .37, fovPortrait: .43 }),
        render: Object.freeze({ normalDPR: 1.35, highDPR: 1.8, lowScale: .7, minAutoScale: .57, scaleStep: .12, lowFPS: 43, lowDuration: 2.5 }),
        timing: Object.freeze({ maxDelta: .045, fpsSmoothing: .045, initialFPS: 60 })
    });
