import numpy as np
from utils.validator import parse_equation

def rk4_method(equation, x0, y0, h, x_end):
    """
    Solve ODE using 4th-order Runge-Kutta method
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
        k1 = h * f(x[i-1], y[i-1])
        k2 = h * f(x[i-1] + h/2, y[i-1] + k1/2)
        k3 = h * f(x[i-1] + h/2, y[i-1] + k2/2)
        k4 = h * f(x[i-1] + h, y[i-1] + k3)
        y[i] = y[i-1] + (k1 + 2*k2 + 2*k3 + k4) / 6
    
    return x, y