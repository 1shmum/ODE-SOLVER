import numpy as np
from utils.validator import parse_equation

def heun_method(equation, x0, y0, h, x_end):
    """
    Solve ODE using Heun's method (improved Euler)
    Args:
        equation: str (e.g., "x + y")
        x0: float - initial x value
        y0: float - initial y value
        h: float - step size
        x_end: float - end of x range
    Returns:
        x: np.array - x values
        y: np.array - corresponding y values
    """
    f = parse_equation(equation)
    x = np.arange(x0, x_end + h, h)
    y = np.zeros(len(x))
    y[0] = y0
    
    for i in range(1, len(x)):
        # Predictor (Euler step)
        y_pred = y[i-1] + h * f(x[i-1], y[i-1])
        # Corrector (Heun's method)
        y[i] = y[i-1] + 0.5 * h * (f(x[i-1], y[i-1]) + f(x[i], y_pred))
    
    return x, y