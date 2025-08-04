import numpy as np
import io
import base64
from matplotlib import pyplot as plt
from methods.analytical import analytical_solution

def calculate_errors(numerical_x, numerical_y, equation):
    """Compare numerical solution with analytical solution"""
    try:
        true_y = analytical_solution(equation, numerical_x, numerical_y[0])
        absolute_error = np.abs(numerical_y - true_y)
        relative_error = np.abs((numerical_y - true_y) / true_y)
        return true_y, absolute_error, relative_error
    except:
        return None, None, None

def create_error_plot(x, numerical_y, true_y, method_name):
    plt.figure(figsize=(10, 6))
    plt.plot(x, numerical_y, 'b-', label='Numerical Solution')
    plt.plot(x, true_y, 'r--', label='Analytical Solution')
    plt.fill_between(x, numerical_y, true_y, color='orange', alpha=0.2, label='Error Area')
    plt.title(f"Solution Comparison: {method_name} vs Analytical")
    plt.xlabel('x')
    plt.ylabel('y(x)')
    plt.legend()
    plt.grid(True)
    
    buffer = io.BytesIO()
    plt.savefig(buffer, format='png')
    buffer.seek(0)
    plot_url = base64.b64encode(buffer.getvalue()).decode('utf-8')
    plt.close()
    return f"data:image/png;base64,{plot_url}"