from flask import Flask, render_template, request, jsonify
from methods.euler import euler_method
from methods.heun import heun_method
from methods.rk4 import rk4_method
from utils.analytical import analytical_solution
from utils.validator import validate_input, parse_equation
import numpy as np
import time
import math

app = Flask(__name__)

def calculate_convergence(equation, x0, y0, x_end, method_func, num_steps=5):
    """
    Calculate convergence rates by testing with progressively smaller step sizes
    Returns: (h_values, errors, convergence_rate)
    """
    h_values = []
    errors = []
    
    # Start with h = (x_end - x0)/10 and halve each time
    initial_h = (x_end - x0) / 10
    for i in range(num_steps):
        h = initial_h / (2 ** i)
        try:
            # Solve with current step size
            x, y = method_func(equation, x0, y0, h, x_end)
            
            # Get analytical solution if available
            true_y = analytical_solution(equation, x, y0)
            if true_y is not None:
                max_error = np.max(np.abs(y - true_y))
                h_values.append(h)
                errors.append(max_error)
        except Exception as e:
            print(f"Error in convergence calculation for h={h}: {str(e)}")
            continue
    
    # Calculate convergence rate (slope of log-log plot)
    convergence_rate = 0
    if len(h_values) >= 2:
        try:
            log_h = [math.log(h) for h in h_values]
            log_e = [math.log(e) for e in errors]
            convergence_rate = np.polyfit(log_h, log_e, 1)[0]
        except:
            pass
    
    return h_values, errors, convergence_rate

@app.route('/')
def index():
    return render_template('index.html')

@app.route('/solve', methods=['POST'])
def solve_ode():
    try:
        data = request.get_json()
        
        # Validate required fields
        required_fields = ['equation', 'x0', 'y0', 'step', 'x_end', 'method']
        if not all(field in data for field in required_fields):
            return jsonify({
                'error': 'Missing required parameters',
                'required': required_fields
            }), 400
            
        # Parse and validate input
        try:
            equation = str(data['equation']).strip()
            x0 = float(data['x0'])
            y0 = float(data['y0'])
            h = float(data['step'])
            x_end = float(data['x_end'])
            method = str(data['method']).lower()
        except (ValueError, TypeError) as e:
            return jsonify({
                'error': 'Invalid parameter types',
                'details': str(e)
            }), 400

        # Additional validation
        if not validate_input(equation, x0, y0, h, x_end):
            return jsonify({
                'error': 'Invalid input parameters',
                'details': 'Check that step size is positive and x_end > x0'
            }), 400

        # Solve ODE using selected method
        start_time = time.time()
        
        try:
            method_func = {
                'euler': euler_method,
                'heun': heun_method,
                'rk4': rk4_method
            }.get(method)
            
            if not method_func:
                return jsonify({
                    'error': 'Invalid method selected',
                    'available_methods': ['euler', 'heun', 'rk4']
                }), 400
            
            x, y = method_func(equation, x0, y0, h, x_end)
        except Exception as e:
            return jsonify({
                'error': 'Failed to solve ODE',
                'details': str(e)
            }), 500

        computation_time = (time.time() - start_time) * 1000  # in milliseconds

        # Calculate analytical solution and errors if available
        try:
            true_y = analytical_solution(equation, x, y0)
            if true_y is not None:
                absolute_error = np.abs(y - true_y)
                # Handle potential division by zero in relative error
                with np.errstate(divide='ignore', invalid='ignore'):
                    relative_error = np.abs((y - true_y) / true_y)
                    relative_error[~np.isfinite(relative_error)] = 0  # Replace inf/nan with 0
            else:
                true_y = absolute_error = relative_error = None
        except Exception as e:
            print(f"Error calculating analytical solution: {e}")
            true_y = absolute_error = relative_error = None

        # Calculate convergence data
        h_values, conv_errors, conv_rate = calculate_convergence(
            equation, x0, y0, x_end, method_func
        )

        # Prepare response
        response = {
            'success': True,
            'method': method,
            'equation': equation,
            'x': x.tolist(),
            'y': y.tolist(),
            'true_y': true_y.tolist() if true_y is not None else None,
            'absolute_error': absolute_error.tolist() if absolute_error is not None else None,
            'relative_error': relative_error.tolist() if relative_error is not None else None,
            'computation_time': computation_time,
            'convergence': {
                'h_values': h_values,
                'errors': conv_errors,
                'rate': conv_rate
            }
        }

        return jsonify(response)

    except Exception as e:
        return jsonify({
            'error': 'Internal server error',
            'details': str(e)
        }), 500

if __name__ == '__main__':
    app.run(debug=True)