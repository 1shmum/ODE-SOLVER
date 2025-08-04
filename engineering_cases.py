ENGINEERING_CASES = {
    "rc_circuit": {
        "name": "RC Circuit Discharge",
        "equation": "-y/0.5",
        "description": "Models voltage decay in an RC circuit with time constant 0.5s. The solution shows exponential decay of voltage across the capacitor.",
        "defaults": {"x0": 0, "y0": 5, "h": 0.1, "x_end": 5}
    },
    "harmonic_oscillator": {
        "name": "Damped Harmonic Oscillator",
        "equation": "-0.1*y - sin(x)",
        "description": "Models a spring-mass system with damping. The solution shows oscillatory behavior with decreasing amplitude over time.",
        "defaults": {"x0": 0, "y0": 1, "h": 0.05, "x_end": 10}
    },
    "population_growth": {
        "name": "Population Growth (Logistic)",
        "equation": "0.2*y*(1 - y/100)",
        "description": "Models population growth with carrying capacity of 100. The solution shows S-shaped growth approaching the carrying capacity.",
        "defaults": {"x0": 0, "y0": 10, "h": 0.5, "x_end": 20}
    },
    "chemical_reaction": {
        "name": "Chemical Reaction Kinetics",
        "equation": "-0.3*y + 0.1*sin(x)",
        "description": "Models concentration change in a chemical reaction with periodic input. The solution shows reaction kinetics with oscillatory behavior.",
        "defaults": {"x0": 0, "y0": 2, "h": 0.1, "x_end": 15}
    }
}