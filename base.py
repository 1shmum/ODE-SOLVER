import numpy as np
from utils.error_analysis import calculate_errors

def convergence_analysis(equation, x0, y0, h_values, x_end, method_func):
    """Analyze convergence rates for different step sizes"""
    errors = []
    for h in h_values:
        x, y = method_func(equation, x0, y0, h, x_end)
        _, abs_error, _ = calculate_errors(x, y, equation)
        if abs_error is not None:
            errors.append(np.mean(abs_error))
    return h_values, errors