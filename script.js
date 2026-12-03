<script>
            const captionsContainer = document.getElementById('captions');
            const statusDiv = document.getElementById('status');
            const btnEnToEs = document.getElementById('btnEnToEs');
            const btnEsToEn = document.getElementById('btnEsToEn');
            const MAX_LINES = 5;

            let currentSourceLang = 'en-US';
            let currentTargetLang = 'es';
            let recognition = null;

            if (!('SpeechRecognition' in window || 'webkitSpeechRecognition' in window)) {
                statusDiv.textContent = 'Error: Speech Recognition not supported.';
                alert('Error: Speech Recognition not supported.');
            } else {
                const Recognition = window.SpeechRecognition || window.webkitSpeechRecognition;

                function initializeRecognition() {
                    if (recognition) {
                        recognition.onresult = null;
                        recognition.onerror = null;
                        recognition.onend = null;
                        try {
                            recognition.stop();
                        } catch (e) {}
                    }
                    recognition = new Recognition();
                    recognition.lang = currentSourceLang;
                    recognition.continuous = true;
                    recognition.interimResults = false;

                    recognition.onresult = async function(event) {
                        statusDiv.textContent = 'Processing...';
                        for (let i = event.resultIndex; i < event.results.length; i++) {
                            if (event.results[i].isFinal) {
                                let transcript = event.results[i][0].transcript.trim();
                                console.log(`Recognized (${currentSourceLang}):`, transcript);
                                if (transcript) {
                                    const translated = await translateText(transcript, currentSourceLang.split('-')[0], currentTargetLang);
                                    console.log(`Translated (${currentTargetLang}):`, translated);
                                    addLine(translated);
                                }
                            }
                        }
                        statusDiv.textContent = `Listening (${currentSourceLang})...`;
                    }
                    ;

                    recognition.onerror = function(event) {
                        console.error('Speech recognition error:', event.error);
                        statusDiv.textContent = `Error: ${event.error}`;
                    }
                    ;

                    recognition.onend = function() {
                        console.log('Speech recognition ended.');
                        if (!statusDiv.textContent.startsWith('Error')) {
                            console.log('Attempting to restart recognition...');
                            setTimeout( () => {
                                try {
                                    if (recognition)
                                        recognition.start();
                                    statusDiv.textContent = `Listening (${currentSourceLang})...`;
                                } catch (e) {
                                    if (e.name !== 'InvalidStateError') {
                                        console.error("Error restarting recognition:", e);
                                        statusDiv.textContent = 'Error: Could not restart mic.';
                                    } else {
                                        console.log("Recognition likely already active.");
                                    }
                                }
                            }
                            , 250);
                        } else {
                            console.log('Not restarting due to previous error.');
                        }
                    }
                    ;
                }

                function addLine(text) {
                    const line = document.createElement('div');
                    line.className = 'line';
                    line.textContent = text;
                    captionsContainer.prepend(line);
                    while (captionsContainer.childNodes.length > MAX_LINES) {
                        captionsContainer.removeChild(captionsContainer.lastChild);
                    }
                }

                async function translateText(text, sourceLangCode, targetLangCode) {
                    const apiUrl = `https://api.mymemory.translated.net/get?q=${encodeURIComponent(text)}&langpair=${sourceLangCode}|${targetLangCode}`;
                    try {
                        const response = await fetch(apiUrl);
                        if (!response.ok)
                            throw new Error(`HTTP error! status: ${response.status}`);
                        const data = await response.json();
                        if (data.responseStatus !== 200) {
                            console.warn('Translation API Error:', data.responseDetails);
                            return `(Translation Error) ${text}`;
                        }
                        return data.responseData.translatedText || `(No Translation) ${text}`;
                    } catch (error) {
                        console.error('Error fetching translation:', error);
                        return `(Fetch Error) ${text}`;
                    }
                }

                btnEnToEs.addEventListener('click', () => {
                    switchLanguage('en-US', 'es');
                    btnEnToEs.classList.add('active');
                    btnEsToEn.classList.remove('active');
                }
                );

                btnEsToEn.addEventListener('click', () => {
                    switchLanguage('es-MX', 'en');
                    btnEsToEn.classList.add('active');
                    btnEnToEs.classList.remove('active');
                }
                );

                function switchLanguage(source, target) {
                    console.log(`Switching language: Source=${source}, Target=${target}`);
                    statusDiv.textContent = 'Switching language... Please Allow Mic Access';
                    currentSourceLang = source;
                    currentTargetLang = target;
                    initializeRecognition();
                    captionsContainer.innerHTML = '';
                    addLine(`Ready for ${source === 'en-US' ? 'English' : 'Spanish'}...`);
                    setTimeout( () => {
                        try {
                            if (recognition)
                                recognition.start();
                        } catch (e) {
                            console.error("Error starting recognition after switch:", e);
                            statusDiv.textContent = 'Error starting mic after switch.';
                            alert("Please ensure microphone permission is allowed.");
                        }
                    }
                    , 250);
                }

                try {
                    initializeRecognition();
                    addLine("Listo para subtítulos en español...");
                    recognition.start();
                    statusDiv.textContent = `Listening (${currentSourceLang})...`;
                } catch (e) {
                    console.error("Error starting recognition initially:", e);
                    statusDiv.textContent = 'Error: Could not start mic.';
                    alert('Could not start microphone. Please check permissions.');
                }
            }
        </script>
    </body>
</html>
