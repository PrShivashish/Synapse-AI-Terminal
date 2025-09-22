import argparse
import os
import re
from flask import Flask, request, jsonify, render_template
from terminal.shell import Shell

# --- Create the Flask app instance globally ---
base_dir = os.path.dirname(__file__)
app = Flask(
    __name__,
    template_folder=os.path.join(base_dir, 'templates'),
    static_folder=os.path.join(base_dir, 'static')
)
shell = Shell()

# --- Define the web routes ---
@app.route('/')
def index():
    return render_template('index.html')

@app.route('/execute', methods=['POST'])
def execute():
    data = request.get_json() or {}
    command = data.get('command', '')
    
    # Set a flag to indicate we're in web mode
    os.environ['TERMINAL_MODE'] = 'web'
    
    output = shell.run_command(command)
    
    # Clean up ANSI escape codes for web display
    ansi_escape = re.compile(r'\x1B(?:[@-Z\\-_]|\[[0-?]*[ -/]*[@-~])')
    clean_output = ansi_escape.sub('', output)
    
    cwd = os.getcwd()
    return jsonify({'output': clean_output, 'cwd': cwd})

@app.route('/cwd', methods=['GET'])
def get_cwd():
    return jsonify({'cwd': os.getcwd()})

# --- Main function to handle CLI vs. Web mode ---
def main():
    parser = argparse.ArgumentParser(description="Synapse AI Terminal")
    parser.add_argument(
        '--mode', choices=['cli', 'web'], default='web', help='Interface mode: cli or web'
    )
    args = parser.parse_args()

    if args.mode == 'cli':
        # Create a new shell instance for the CLI to avoid conflicts
        cli_shell = Shell()
        cli_shell.run()
    else:
        # For web mode, the Gunicorn server will run the global 'app' instance
        # This part is for local development only
        port = int(os.environ.get('PORT', 5000))
        host = '0.0.0.0'
        print(f"Starting Flask app for local development on http://{host}:{port}")
        app.run(host=host, port=port, debug=True)

if __name__ == '__main__':
    main()
