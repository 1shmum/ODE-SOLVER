import numpy as np
import re
from math import *

def parse_equation(equation_str):
    """Convert equation string to callable function"""
    # Sanitize input
    equation_str = equation_str.lower().replace('^', '**')
    
    # Validate allowed characters
    if not re.match(r'^[xyz0-9+\-*/\s().,=]+$', equation_str):
        raise ValueError("Invalid characters in equation")
    
    def equation_func(x, y):
        try:
            # Replace variables with their values
            expr = equation_str.replace('x', f'({x})').replace('y', f'({y})')
            return eval(expr, {'__builtins__': None}, 
                      {'sin': sin, 'cos': cos, 'exp': exp, 'log': log, 'sqrt': sqrt})
        except Exception as e:
            raise ValueError(f"Error evaluating equation: {e}")
    
    return equation_func

def validate_input(equation, x0, y0, h, x_end):
    """Validate all ODE input parameters"""
    try:
        # Test equation parsing
        test_func = parse_equation(equation)
        test_func(1.0, 1.0)  # Test evaluation
        
        # Check numerical parameters
        if h <= 0 or h > (x_end - x0):
            return False
        if x_end <= x0:
            return False
            
        return True
    except:
        return False