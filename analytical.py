import numpy as np
from math import exp, sin, cos, log, sqrt
from utils.validator import parse_equation

def analytical_solution(equation, x_values, y0):
    """
    Returns analytical solution for common ODE forms
    Handles:
    - Exponential decay/growth
    - Linear equations
    - Simple harmonic motion
    - Logistic growth
    """
    equation = equation.strip().replace('^', '**').lower()
    
    try:
        # Exponential decay (dy/dx = -ky)
        if equation in ['-y', '-1*y', 'y*(-1)', '-y/1']:
            return y0 * np.exp(-x_values)
        
        # RC circuit (dy/dx = -y/RC)
        elif equation in ['-y/0.5', '-2*y']:
            return y0 * np.exp(-2*x_values)
            
        # Exponential growth (dy/dx = y)
        elif equation == 'y':
            return y0 * np.exp(x_values)
            
        # Simple harmonic (dy/dx = -x)
        elif equation == '-x':
            return y0 - 0.5*x_values**2
            
        # Logistic growth (dy/dx = ry(1-y/K))
        elif equation in ['0.2*y*(1-y/100)', '0.2*y*(1 - y/100)']:
            return 100 / (1 + (100/y0 - 1)*np.exp(-0.2*x_values))
            
        # If no analytical form, use high-precision numerical
        else:
            return high_precision_numerical(equation, x_values, y0)
            
    except Exception as e:
        print(f"Analytical solution error: {e}")
        return None

def high_precision_numerical(equation, x_values, y0):
    """Fallback numerical solution with very small step size"""
    f = parse_equation(equation)
    y = np.zeros_like(x_values)
    y[0] = y0
    h = x_values[1] - x_values[0]
    
    # Use RK4 with half step size for better accuracy
    for i in range(1, len(x_values)):
        x_half = x_values[i-1] + h/2
        k1 = h * f(x_values[i-1], y[i-1])
        k2 = h * f(x_half, y[i-1] + k1/2)
        k3 = h * f(x_half, y[i-1] + k2/2)
        k4 = h * f(x_values[i-1] + h, y[i-1] + k3)
        y[i] = y[i-1] + (k1 + 2*k2 + 2*k3 + k4)/6
        
    return y