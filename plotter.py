import matplotlib
matplotlib.use('Agg')  # Set non-interactive backend
import matplotlib.pyplot as plt
import io
import base64

def create_plot(x, y, equation, method):
    """
    Generate solution plot as base64-encoded image
    Args:
        x: np.array - x values
        y: np.array - y values
        equation: str - ODE equation
        method: str - numerical method used
    Returns:
        str: base64 encoded PNG image
    """
    plt.figure(figsize=(10, 6))
    
    # Main plot styling
    plt.plot(x, y, 'b-', linewidth=2, label=f'{method.upper()} Solution')
    plt.title(f"Solution of dy/dx = {equation}", fontsize=14, pad=20)
    plt.xlabel('x', fontsize=12)
    plt.ylabel('y(x)', fontsize=12)
    
    # Grid and legend
    plt.grid(True, linestyle='--', alpha=0.7)
    plt.legend(fontsize=12)
    
    # Adjust layout
    plt.tight_layout()
    
    # Save to buffer
    buffer = io.BytesIO()
    plt.savefig(buffer, format='png', dpi=100, bbox_inches='tight')
    plt.close()
    
    # Return base64 string
    return f"data:image/png;base64,{base64.b64encode(buffer.getvalue()).decode('utf-8')}"