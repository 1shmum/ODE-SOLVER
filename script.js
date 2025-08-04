// Engineering Case Studies
const ENGINEERING_CASES = {
    "rc_circuit": {
        "name": "RC Circuit Discharge",
        "equation": "-y/0.5",
        "description": "Models voltage decay in an RC circuit with time constant 0.5s. The solution shows exponential decay of voltage across the capacitor.",
        "defaults": {"x0": 0, "y0": 5, "h": 0.1, "x_end": 5},
        "has_analytical": true
    },
    "harmonic_oscillator": {
        "name": "Damped Harmonic Oscillator",
        "equation": "-0.1*y - sin(x)",
        "description": "Models a spring-mass system with damping. The solution shows oscillatory behavior with decreasing amplitude over time.",
        "defaults": {"x0": 0, "y0": 1, "h": 0.05, "x_end": 10},
        "has_analytical": false
    },
    "population_growth": {
        "name": "Population Growth (Logistic)",
        "equation": "0.2*y*(1 - y/100)",
        "description": "Models population growth with carrying capacity of 100. The solution shows S-shaped growth approaching the carrying capacity.",
        "defaults": {"x0": 0, "y0": 10, "h": 0.5, "x_end": 20},
        "has_analytical": true
    },
    "chemical_reaction": {
        "name": "Chemical Reaction Kinetics",
        "equation": "-0.3*y + 0.1*sin(x)",
        "description": "Models concentration change in a chemical reaction with periodic input. The solution shows reaction kinetics with oscillatory behavior.",
        "defaults": {"x0": 0, "y0": 2, "h": 0.1, "x_end": 15},
        "has_analytical": false
    }
};

// DOM Elements
const form = document.getElementById('odeForm');
const engineeringCasesSelect = document.getElementById('engineeringCases');
const caseDescription = document.getElementById('caseDescription');
const tabs = document.querySelectorAll('.tab');
const tabContents = document.querySelectorAll('.tab-content');
const solveBtn = document.querySelector('.solve-btn');

// Current solution data
let currentSolution = null;
let comparisonData = [];

// Initialize Particles.js and setup event listeners
document.addEventListener('DOMContentLoaded', function() {
    particlesJS('particles-js', {
        "particles": {
            "number": { "value": 80, "density": { "enable": true, "value_area": 800 } },
            "color": { "value": "#08f7fe" },
            "shape": { "type": "circle" },
            "opacity": { "value": 0.5, "random": true },
            "size": { "value": 3, "random": true },
            "line_linked": { "enable": true, "distance": 150, "color": "#08f7fe", "opacity": 0.2, "width": 1 },
            "move": { "enable": true, "speed": 2, "direction": "none", "random": true, "straight": false, "out_mode": "out" }
        },
        "interactivity": {
            "events": { "onhover": { "enable": true, "mode": "repulse" } }
        }
    });

    setupEngineeringCases();
    setupTabs();
    form.addEventListener('submit', handleFormSubmit);
    document.getElementById('exportCSV').addEventListener('click', exportCSV);
    document.getElementById('exportPNG').addEventListener('click', exportPNG);
    document.getElementById('copyData').addEventListener('click', copyDataToClipboard);
});

function setupEngineeringCases() {
    engineeringCasesSelect.addEventListener('change', function() {
        const caseId = this.value;
        
        if (caseId === 'custom') {
            caseDescription.innerHTML = '';
            return;
        }
        
        const caseData = ENGINEERING_CASES[caseId];
        document.getElementById('equation').value = caseData.equation;
        document.getElementById('x0').value = caseData.defaults.x0;
        document.getElementById('y0').value = caseData.defaults.y0;
        document.getElementById('step').value = caseData.defaults.h;
        document.getElementById('x_end').value = caseData.defaults.x_end;
        
        caseDescription.innerHTML = `
            <p><strong>${caseData.name}</strong></p>
            <p>${caseData.description}</p>
            <p><strong>Equation:</strong> dy/dx = ${caseData.equation}</p>
            <p><strong>Analytical Solution:</strong> ${caseData.has_analytical ? 'Available' : 'Not available'}</p>
        `;
    });
}

function setupTabs() {
    tabs.forEach(tab => {
        tab.addEventListener('click', function() {
            const tabId = this.getAttribute('data-tab');
            
            tabs.forEach(t => t.classList.remove('active'));
            this.classList.add('active');
            
            tabContents.forEach(content => content.classList.remove('active'));
            document.getElementById(tabId).classList.add('active');
            
            if (tabId === 'comparison' && comparisonData.length > 0) {
                renderComparisonPlot();
            }
            if (tabId === 'convergence' && currentSolution) {
                renderConvergencePlot();
            }
        });
    });
}

async function handleFormSubmit(e) {
    e.preventDefault();
    
    const formData = {
        equation: document.getElementById('equation').value,
        x0: parseFloat(document.getElementById('x0').value),
        y0: parseFloat(document.getElementById('y0').value),
        step: parseFloat(document.getElementById('step').value),
        x_end: parseFloat(document.getElementById('x_end').value),
        method: document.querySelector('input[name="method"]:checked').value
    };
    
    if (!validateInput(formData)) {
        return;
    }
    
    toggleLoading(true);
    
    try {
        const startTime = performance.now();
        const response = await fetch('/solve', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(formData)
        });
        
        if (!response.ok) {
            const errorData = await response.json();
            throw new Error(errorData.error || 'Failed to solve ODE');
        }
        
        const data = await response.json();
        const endTime = performance.now();
        
        currentSolution = {
            ...data,
            computationTime: data.computation_time || (endTime - startTime),
            method: formData.method,
            equation: formData.equation,
            x: data.x,
            y: data.y,
            true_y: data.true_y || null,
            absolute_error: data.absolute_error || null,
            relative_error: data.relative_error || null,
            convergence: data.convergence || null
        };
        
        // Update comparison data
        const existingIndex = comparisonData.findIndex(sol => sol.method === formData.method);
        if (existingIndex >= 0) {
            comparisonData[existingIndex] = currentSolution;
        } else {
            comparisonData.push(currentSolution);
        }
        
        renderSolution();
        updatePerformanceMetrics();
        renderDataTable();
        
    } catch (error) {
        showError(error.message);
    } finally {
        toggleLoading(false);
    }
}

function validateInput(formData) {
    document.querySelectorAll('.error-message').forEach(el => el.remove());
    
    if (isNaN(formData.x0) || isNaN(formData.y0) || isNaN(formData.step) || isNaN(formData.x_end)) {
        showError("All numerical values must be valid numbers");
        return false;
    }
    
    if (formData.step <= 0) {
        showError("Step size must be positive");
        return false;
    }
    
    if (formData.x_end <= formData.x0) {
        showError("End x must be greater than initial x");
        return false;
    }
    
    if (!formData.equation || formData.equation.trim() === '') {
        showError("Please enter an equation");
        return false;
    }
    
    return true;
}

function toggleLoading(isLoading) {
    if (isLoading) {
        solveBtn.innerHTML = '<i class="fas fa-spinner fa-spin"></i> SOLVING...';
        solveBtn.disabled = true;
    } else {
        solveBtn.innerHTML = '<i class="fas fa-calculator"></i> SOLVE ODE';
        solveBtn.disabled = false;
    }
}

function renderSolution() {
    if (!currentSolution) return;
    
    // Clear previous plots
    document.getElementById('plotContainer').innerHTML = '';
    document.getElementById('errorPlotContainer').innerHTML = '';
    document.getElementById('convergencePlotContainer').innerHTML = '';
    
    // Main solution plot with improved layout
    const solutionLayout = {
        title: `Solution: dy/dx = ${currentSolution.equation}`,
        xaxis: { title: 'x' },
        yaxis: { title: 'y(x)' },
        margin: { t: 60, r: 40, b: 60, l: 60 },
        legend: { orientation: 'h', y: 1.1 }
    };
    
    if (currentSolution.true_y) {
        renderPlot('plotContainer', [
            {
                x: currentSolution.x,
                y: currentSolution.true_y,
                type: 'scatter',
                mode: 'lines',
                name: 'Analytical Solution',
                line: { color: '#fe53bb', width: 3 }
            },
            {
                x: currentSolution.x,
                y: currentSolution.y,
                type: 'scatter',
                mode: 'lines',
                name: `${currentSolution.method} Solution`,
                line: { color: '#08f7fe', width: 3 }
            }
        ], solutionLayout);
    } else {
        renderPlot('plotContainer', [{
            x: currentSolution.x,
            y: currentSolution.y,
            type: 'scatter',
            mode: 'lines',
            name: `${currentSolution.method} Solution`,
            line: { color: '#08f7fe', width: 3 }
        }], solutionLayout);
    }
    
    // Error plot if analytical solution exists
    if (currentSolution.true_y) {
        renderErrorAnalysis();
    } else {
        document.getElementById('errorPlotContainer').innerHTML = 
            '<div class="no-data-message">No analytical solution available for error analysis</div>';
    }
    
    // Convergence plot
    renderConvergencePlot();
    
    // Activate the solution tab
    document.querySelector('.tab[data-tab="solution"]').click();
}

function renderErrorAnalysis() {
    if (!currentSolution.true_y) return;
    
    const errorData = [{
        x: currentSolution.x,
        y: currentSolution.absolute_error,
        type: 'scatter',
        mode: 'lines',
        name: 'Absolute Error',
        line: { color: '#fe53bb', width: 2 }
    }];
    
    if (currentSolution.relative_error && !currentSolution.relative_error.some(isNaN)) {
        errorData.push({
            x: currentSolution.x,
            y: currentSolution.relative_error,
            type: 'scatter',
            mode: 'lines',
            name: 'Relative Error',
            line: { color: '#7122fa', width: 2 },
            yaxis: 'y2'
        });
    }
    
    renderPlot('errorPlotContainer', errorData, {
        title: 'Error Analysis',
        yaxis: { title: 'Absolute Error' },
        yaxis2: {
            title: 'Relative Error',
            overlaying: 'y',
            side: 'right',
            showgrid: false
        },
        margin: { t: 60, r: 60, b: 60, l: 60 }
    });
    
    // Update error metrics
    if (currentSolution.absolute_error) {
        const maxError = Math.max(...currentSolution.absolute_error);
        const meanError = currentSolution.absolute_error.reduce((a, b) => a + b, 0) / currentSolution.absolute_error.length;
        
        document.getElementById('maxError').textContent = maxError.toExponential(4);
        document.getElementById('meanError').textContent = meanError.toExponential(4);
    }
}

function renderConvergencePlot() {
    const container = document.getElementById('convergencePlotContainer');
    container.innerHTML = '';
    
    if (!currentSolution?.convergence || 
        !currentSolution.convergence.h_values || 
        !currentSolution.convergence.errors ||
        currentSolution.convergence.h_values.length < 2) {
        container.innerHTML = '<div class="no-data-message">Not enough data for convergence analysis</div>';
        return;
    }
    
    // Filter valid points
    const validPoints = currentSolution.convergence.h_values.map((h, i) => ({
        h,
        error: currentSolution.convergence.errors[i]
    })).filter(point => point.error !== null && point.error > 0);
    
    if (validPoints.length < 2) {
        container.innerHTML = '<div class="no-data-message">Not enough valid data points for convergence analysis</div>';
        return;
    }
    
    const h_values = validPoints.map(p => p.h);
    const errors = validPoints.map(p => p.error);
    
    // Calculate theoretical convergence rate based on method
    let theoreticalRate = 1;
    if (currentSolution.method === 'heun') theoreticalRate = 2;
    if (currentSolution.method === 'rk4') theoreticalRate = 4;
    
    // Create plot data
    const plotData = [{
        x: h_values,
        y: errors,
        type: 'scatter',
        mode: 'lines+markers',
        name: 'Empirical Error',
        line: { color: '#08f7fe', width: 2 },
        marker: { size: 8 }
    }];
    
    // Add theoretical convergence line if we have at least 2 points
    if (h_values.length >= 2) {
        const firstError = errors[0];
        const theoreticalErrors = h_values.map(h => firstError * Math.pow(h/h_values[0], theoreticalRate));
        
        plotData.push({
            x: h_values,
            y: theoreticalErrors,
            type: 'scatter',
            mode: 'lines',
            name: `Theoretical O(h^${theoreticalRate})`,
            line: { color: '#fe53bb', width: 2, dash: 'dash' }
        });
    }
    
    // Calculate empirical convergence rate
    const logH = h_values.map(h => Math.log(h));
    const logE = errors.map(e => Math.log(e));
    const empiricalRate = (logE[logE.length-1] - logE[0]) / (logH[logH.length-1] - logH[0]);
    
    // Update convergence info
    document.getElementById('convergenceRate').innerHTML = `
        <p><strong>Empirical Convergence Rate:</strong> ${empiricalRate.toFixed(2)}</p>
        <p><strong>Theoretical Rate:</strong> O(h^${theoreticalRate})</p>
        <p>As step size decreases, error should decrease at rate h^${theoreticalRate}</p>
    `;
    
    // Create plot
    renderPlot('convergencePlotContainer', plotData, {
        title: 'Convergence Analysis',
        xaxis: {
            type: 'log',
            title: 'Step Size (h)',
            autorange: 'reversed'
        },
        yaxis: {
            type: 'log',
            title: 'Maximum Error'
        },
        margin: { t: 60, r: 40, b: 60, l: 60 },
        showlegend: true
    });
}

function renderComparisonPlot() {
    const container = document.getElementById('comparisonPlotContainer');
    container.innerHTML = '';
    
    if (comparisonData.length === 0) {
        container.innerHTML = '<div class="no-data-message">No comparison data available</div>';
        return;
    }
    
    const colors = ['#08f7fe', '#fe53bb', '#7122fa', '#00ff88'];
    const plotData = comparisonData.map((solution, index) => ({
        x: solution.x,
        y: solution.y,
        type: 'scatter',
        mode: 'lines',
        name: `${solution.method.toUpperCase()} Solution`,
        line: { width: 2, color: colors[index % colors.length] }
    }));
    
    renderPlot('comparisonPlotContainer', plotData, {
        title: 'Method Comparison',
        xaxis: { title: 'x' },
        yaxis: { title: 'y(x)' },
        margin: { t: 60, r: 40, b: 60, l: 60 },
        legend: { orientation: 'h', y: 1.1 }
    });
    
    // Update comparison table
    const tableBody = document.getElementById('methodComparisonBody');
    tableBody.innerHTML = '';
    
    comparisonData.forEach(solution => {
        const maxError = solution.true_y ? 
            Math.max(...solution.absolute_error).toExponential(4) : 'N/A';
        
        const row = document.createElement('tr');
        row.innerHTML = `
            <td>${solution.method.toUpperCase()}</td>
            <td>${maxError}</td>
            <td>${solution.computationTime.toFixed(2)} ms</td>
            <td>${getStabilityIndicator(solution)}</td>
        `;
        tableBody.appendChild(row);
    });
}

function getStabilityIndicator(solution) {
    if (!solution.true_y) return '<span style="color:#b0b0b0">N/A</span>';
    
    const maxError = Math.max(...solution.absolute_error);
    if (maxError < 0.001) return '<span style="color:#00ff88">Excellent</span>';
    if (maxError < 0.01) return '<span style="color:#a0ff88">Good</span>';
    if (maxError < 0.1) return '<span style="color:#ffbb00">Fair</span>';
    return '<span style="color:#ff3860">Unstable</span>';
}

function renderPlot(containerId, data, layout) {
    const container = document.getElementById(containerId);
    container.innerHTML = '';
    
    if (typeof layout === 'string') {
        layout = { title: layout };
    }
    
    const defaultLayout = {
        plot_bgcolor: 'rgba(15, 15, 26, 0)',
        paper_bgcolor: 'rgba(0, 0, 0, 0)',
        font: { color: '#e0e0e0' },
        margin: { t: 60, r: 40, b: 60, l: 60 },
        legend: { 
            orientation: 'h',
            y: 1.1,
            x: 0.5,
            xanchor: 'center'
        },
        autosize: true,
        hovermode: 'closest'
    };
    
    try {
        Plotly.newPlot(container, Array.isArray(data) ? data : [data], {
            ...defaultLayout,
            ...layout
        }, { responsive: true }).then(() => {
            Plotly.Plots.resize(container);
        });
    } catch (error) {
        container.innerHTML = `<div class="error-message">Error rendering plot: ${error.message}</div>`;
    }
}

function renderDataTable() {
    if (!currentSolution) return;
    
    const tableBody = document.getElementById('dataTableBody');
    tableBody.innerHTML = '';
    
    const maxRows = 100;
    const step = Math.max(1, Math.floor(currentSolution.x.length / maxRows));
    
    for (let i = 0; i < currentSolution.x.length; i += step) {
        const row = document.createElement('tr');
        
        const xCell = document.createElement('td');
        xCell.textContent = currentSolution.x[i].toFixed(4);
        
        const yCell = document.createElement('td');
        yCell.textContent = currentSolution.y[i].toExponential(4);
        
        const errorCell = document.createElement('td');
        if (currentSolution.true_y && currentSolution.absolute_error) {
            errorCell.textContent = currentSolution.absolute_error[i].toExponential(4);
        } else {
            errorCell.textContent = 'N/A';
            errorCell.style.color = '#b0b0b0';
        }
        
        row.appendChild(xCell);
        row.appendChild(yCell);
        row.appendChild(errorCell);
        tableBody.appendChild(row);
    }
}

function updatePerformanceMetrics() {
    if (!currentSolution) return;
    
    document.getElementById('computationTime').textContent = 
        `${currentSolution.computationTime.toFixed(2)} ms`;
    document.getElementById('stepCount').textContent = 
        currentSolution.x.length;
    
    if (currentSolution.true_y) {
        document.getElementById('stabilityIndicator').innerHTML = 
            getStabilityIndicator(currentSolution);
    } else {
        document.getElementById('stabilityIndicator').innerHTML = 
            '<span style="color:#b0b0b0">N/A</span>';
    }
}

function exportCSV() {
    if (!currentSolution) {
        showError("No solution data to export");
        return;
    }
    
    let csvContent = "data:text/csv;charset=utf-8,";
    csvContent += "x,y(x),Absolute Error\n";
    
    for (let i = 0; i < currentSolution.x.length; i++) {
        const error = currentSolution.true_y && currentSolution.absolute_error ? 
            currentSolution.absolute_error[i] : 'N/A';
        csvContent += `${currentSolution.x[i]},${currentSolution.y[i]},${error}\n`;
    }
    
    const encodedUri = encodeURI(csvContent);
    const link = document.createElement("a");
    link.setAttribute("href", encodedUri);
    link.setAttribute("download", `ode_solution_${currentSolution.method}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
}

function exportPNG() {
    if (!currentSolution) {
        showError("No plot to export");
        return;
    }
    
    Plotly.toImage(document.getElementById('plotContainer'), {
        format: 'png',
        width: 1200,
        height: 800
    }).then(function(dataUrl) {
        const link = document.createElement('a');
        link.href = dataUrl;
        link.download = `ode_solution_${currentSolution.method}.png`;
        link.click();
    }).catch(error => {
        showError(`Failed to export plot: ${error.message}`);
    });
}

function copyDataToClipboard() {
    if (!currentSolution) {
        showError("No data to copy");
        return;
    }
    
    let textContent = `x\ty(x)\tError\n`;
    for (let i = 0; i < Math.min(100, currentSolution.x.length); i++) {
        const error = currentSolution.true_y && currentSolution.absolute_error ? 
            currentSolution.absolute_error[i].toExponential(4) : 'N/A';
        textContent += `${currentSolution.x[i].toFixed(4)}\t${currentSolution.y[i].toExponential(4)}\t${error}\n`;
    }
    
    navigator.clipboard.writeText(textContent).then(() => {
        const copyBtn = document.getElementById('copyData');
        const originalText = copyBtn.innerHTML;
        copyBtn.innerHTML = '<i class="fas fa-check"></i> Copied!';
        setTimeout(() => {
            copyBtn.innerHTML = originalText;
        }, 2000);
    }).catch(error => {
        showError(`Failed to copy data: ${error.message}`);
    });
}

function showError(message) {
    document.querySelectorAll('.error-message').forEach(el => el.remove());
    
    const errorDiv = document.createElement('div');
    errorDiv.className = 'error-message pulse';
    errorDiv.innerHTML = `
        <i class="fas fa-exclamation-circle"></i>
        <span>${message}</span>
    `;
    
    const container = document.querySelector('.visualization-panel .tab-content.active') || 
                     document.querySelector('.control-panel');
    container.prepend(errorDiv);
    
    setTimeout(() => {
        errorDiv.remove();
    }, 5000);
}