import argparse
import os
from flask import Flask, request, jsonify, render_template
from terminal.preview import run_preview

# --- Create the Flask app instance globally ---
base_dir = os.path.dirname(__file__)
app = Flask(
    __name__,
    template_folder=os.path.join(base_dir, 'templates'),
    static_folder=os.path.join(base_dir, 'static')
)
app.config["MAX_CONTENT_LENGTH"] = 4096

# --- Define the web routes ---
@app.route('/')
def index():
    return render_template('index.html')

@app.route('/execute', methods=['POST'])
def execute():
    data = request.get_json(silent=True)
    command = data.get("command") if isinstance(data, dict) else None
    if not isinstance(command, str) or not command.strip() or len(command) > 256:
        return jsonify(output="Error: Enter a command of 1 to 256 characters.", cwd="/demo"), 400
    return jsonify(output=run_preview(command), cwd="/demo")


@app.route('/cwd', methods=['GET'])
def get_cwd():
    return jsonify(cwd="/demo")

# --- Main function to handle CLI vs. Web mode ---
def main():
    parser = argparse.ArgumentParser(description="Synapse AI Terminal")
    parser.add_argument(
        '--mode', choices=['cli', 'web'], default='web', help='Interface mode: cli or web'
    )
    args = parser.parse_args()

    if args.mode == 'cli':
        # Create a new shell instance for the CLI to avoid conflicts
        from terminal.shell import Shell
        cli_shell = Shell()
        cli_shell.run()
    else:
        # For web mode, the Gunicorn server will run the global 'app' instance
        # This part is for local development only
        port = int(os.environ.get('PORT', 5000))
        host = os.getenv('SYNAPSE_BIND', '127.0.0.1')
        print(f"Starting Flask app for local development on http://{host}:{port}")
        app.run(host=host, port=port, debug=False)

if __name__ == '__main__':
    main()
