let currentPath = '';
let commandHistory = [];
let historyIndex = -1;
let commandCount = 0;

document.addEventListener('DOMContentLoaded', function() {
    const input = document.getElementById('command-input');
    const output = document.getElementById('output');
    const clearBtn = document.getElementById('clearBtn');
    const helpBtn = document.getElementById('helpBtn');
    const micBtn = document.getElementById('micBtn');
    const statusElement = document.getElementById('status');
    const cwdElement = document.getElementById('cwd');
    const timeElement = document.getElementById('time');
    const commandCountElement = document.getElementById('commandCount');

    // --- Voice Recognition Setup ---
    const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
    let recognition;

    if (SpeechRecognition) {
        recognition = new SpeechRecognition();
        recognition.continuous = false;
        recognition.lang = 'en-US';
        recognition.interimResults = false;
        recognition.maxAlternatives = 1;

        recognition.onstart = () => {
            micBtn.style.color = '#68d391'; // Green color when listening
            statusElement.textContent = 'Listening...';
        };

        recognition.onend = () => {
            micBtn.style.color = ''; // Reset color
            statusElement.textContent = 'Ready';
        };

        recognition.onresult = (event) => {
            const spokenText = event.results[0][0].transcript;
            input.value = spokenText;
            executeCommand(spokenText);
        };

        recognition.onerror = (event) => {
            console.error('Speech recognition error:', event.error);
            statusElement.textContent = 'Mic Error';
        };

    } else {
        if(micBtn) micBtn.style.display = 'none';
        console.log("Speech Recognition not supported in this browser.");
    }
    // --- End of Voice Recognition Setup ---

    // Initialize
    updateCurrentPath();
    updateTime();
    setInterval(updateTime, 1000);

    // Input focus and event handling
    input.focus();
    
    document.addEventListener('click', (e) => {
        if (e.target !== micBtn && !window.getSelection().toString()) {
            input.focus();
        }
    });

    // Command input handling
    input.addEventListener('keydown', function(e) {
        if (e.key === 'Enter') {
            e.preventDefault();
            const command = input.value.trim();
            if (command) {
                executeCommand(command);
            }
        }
    });

    // Button event handlers
    if (clearBtn) clearBtn.addEventListener('click', clearTerminal);
    if (helpBtn) helpBtn.addEventListener('click', () => executeCommand('help'));
    if (micBtn) micBtn.addEventListener('click', () => recognition.start());

    // Command chips functionality
    document.querySelectorAll('.chip').forEach(chip => {
        chip.addEventListener('click', function() {
            const command = this.getAttribute('data-cmd');
            executeCommand(command);
        });
    });

    // --- Core Functions ---
    function executeCommand(command) {
        if (!command) return;
        
        input.value = '';
        addToOutput(`<div class="command-line"><span class="command-prompt">$</span><span class="command-text">${escapeHtml(command)}</span></div>`);
        commandHistory.unshift(command);
        historyIndex = -1;
        commandCount++;
        updateCommandCount();

        const container = document.querySelector('.terminal-input-container');
        container.classList.add('executing');
        statusElement.textContent = 'Executing...';

        fetch('/execute', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ command: command })
        })
        .then(response => response.json())
        .then(data => {
            container.classList.remove('executing');
            statusElement.textContent = 'Ready';
            if (command.trim().toLowerCase() === 'clear') return clearTerminal();

            if (data.output) {
                const outputClass = data.output.includes('Error:') || data.output.includes('❌') ? 'error-output' : '';
                addToOutput(`<div class="command-output ${outputClass}">${escapeHtml(data.output)}</div>`);
                speak(command, data.output);
            }

            updateCurrentPath();
            output.scrollTop = output.scrollHeight;
        })
        .catch(error => {
            container.classList.remove('executing');
            statusElement.textContent = 'Error';
            const errorMessage = `Network error: ${error.message}`;
            addToOutput(`<div class="command-output error-output">${escapeHtml(errorMessage)}</div>`);
            speak('error', errorMessage);
        });
    }

    // --- Final, Intelligent Summarizer ---
    function summarizeForSpeech(command, outputText) {
        const lowerCmd = command.toLowerCase().trim();
        const lowerOut = outputText.toLowerCase();

        if (lowerOut.includes('error:') || lowerOut.includes('❌')) {
            return "An error occurred.";
        }
        
        // Detailed responses using pattern matching
        const cpuMatch = outputText.match(/CPU Usage: ([\d.]+)%/);
        if (cpuMatch) {
            return `The current CPU usage is ${cpuMatch[1]} percent.`;
        }

        const memMatch = outputText.match(/Memory Usage: ([\d.]+)%/);
        if (memMatch) {
            return `The current memory usage is ${memMatch[1]} percent.`;
        }

        if (lowerCmd === 'pwd') {
            const path = outputText.split(': ')[1];
            return path ? `The current directory is ${path}.` : "Displaying the current directory.";
        }

        // Summaries for list-based commands
        if (lowerCmd.startsWith('ls')) {
            return "Displaying the contents of the directory.";
        }
        if (lowerCmd.startsWith('search')) {
            if (lowerOut.includes('no matches found')) {
                return "No matches were found.";
            }
            const countMatch = outputText.match(/Found (\d+) matches/);
            return countMatch ? `I found ${countMatch[1]} matches for your search.` : "Here are the search results.";
        }
        if (['ps', 'history', 'tree', 'sysinfo', 'help'].includes(lowerCmd)) {
             return "Showing the information you requested on the screen.";
        }
       
        // Simple confirmations for actions that produce short output
        if (lowerOut.startsWith('[ok]') || lowerOut.startsWith('✅') || lowerOut.startsWith('content written')) {
             return "Done.";
        }

        // Fallback for python scripts or commands with unknown output
        if (lowerCmd.startsWith('python') || lowerCmd.startsWith('run')) {
            return "The script has finished running.";
        }

        return "Command executed.";
    }

    function speak(command, outputText) {
        const summary = summarizeForSpeech(command, outputText);
        const utterance = new SpeechSynthesisUtterance(summary);
        window.speechSynthesis.speak(utterance);
    }

    function addToOutput(html) {
        output.insertAdjacentHTML('beforeend', html);
        output.scrollTop = output.scrollHeight;
    }

    function clearTerminal() {
        output.innerHTML = `<div class="welcome-message"><pre class="welcome-ascii">
┌─────────────────────────────────────────────────────────────┐
│                       Welcome to Synapse                      │
│                                                             │
│  Type 'help' to see available commands                      │
│  Use natural language - try "show me all text files"        │
└─────────────────────────────────────────────────────────────┘
</pre></div>`;
    }

    function updateCurrentPath() {
        fetch('/cwd').then(response => response.json()).then(data => {
            currentPath = data.cwd;
            if (cwdElement) cwdElement.textContent = currentPath;
        });
    }

    function updateTime() {
        if (timeElement) timeElement.textContent = new Date().toLocaleTimeString();
    }

    function updateCommandCount() {
        if (commandCountElement) commandCountElement.textContent = commandCount;
    }

    function escapeHtml(text) {
        const div = document.createElement('div');
        div.textContent = text;
        return div.innerHTML;
    }
});
