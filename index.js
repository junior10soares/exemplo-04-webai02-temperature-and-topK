const aiContext = {
    session: null,
    abortController: null,
    isGenerating: false,
};

const elements = {
    temperature: document.getElementById('temperature'),
    temperatureValue: document.getElementById('temp-value'),

    topK: document.getElementById('topK'),
    topKValue: document.getElementById('topk-value'),

    form: document.getElementById('question-form'),

    questionInput:
        document.getElementById('question'),

    output:
        document.getElementById('output'),

    button:
        document.getElementById('ask-button'),

    year:
        document.getElementById('year'),
};

function setupEventListeners() {

    // ========================================================
    // 🌡️ Temperatura
    // ========================================================
    elements.temperature.addEventListener(
        'input',
        (e) => {

            elements.temperatureValue.textContent =
                e.target.value;
        }
    );

    // ========================================================
    // 🔝 TOP-K
    // ========================================================
    elements.topK.addEventListener(
        'input',
        (e) => {

            elements.topKValue.textContent =
                e.target.value;
        }
    );

    elements.form.addEventListener(
        'submit',
        async (event) => {

            event.preventDefault();

            if (aiContext.isGenerating) {

                stopGeneration();

                return;
            }

            await onSubmitQuestion();
        }
    );
}

function stopGeneration() {

    aiContext.abortController?.abort();

    aiContext.isGenerating = false;

    elements.button.textContent =
        'Enviar';

    elements.button.classList.remove(
        'stop-button'
    );
}

function startGeneration() {

    aiContext.isGenerating = true;

    elements.button.textContent =
        'Parar';

    elements.button.classList.add(
        'stop-button'
    );
}

// ============================================================
// 🚀 ENVIA PERGUNTA
// ============================================================
async function onSubmitQuestion() {

    const question =
        elements.questionInput.value.trim();

    if (!question) {
        return;
    }
    // ========================================================
    // 📥 Configurações
    // ========================================================
    const temperature =
        parseFloat(elements.temperature.value);

    const topK =
        parseInt(elements.topK.value);
    console.log({
        question,
        temperature,
        topK
    });
    startGeneration();
    elements.output.textContent =
        'Processando...';
    try {

        const stream =
            await askAI(
                question,
                temperature,
                topK
            );
        elements.output.textContent = '';
        for await (const chunk of stream) {

            if (
                aiContext.abortController.signal.aborted
            ) {
                break;
            }

            elements.output.textContent += chunk;
        }

    } catch (error) {

        console.error(error);

        elements.output.textContent =
            `Erro: ${error.message}`;

    } finally {

        stopGeneration();
    }
}
// ============================================================
// 🧠 IA
// ============================================================
async function* askAI(
    question,
    temperature,
    topK
) {
    aiContext.abortController?.abort();
    aiContext.abortController =
        new AbortController();
    if (aiContext.session) {

        aiContext.session.destroy();
    }
    const session =
        await LanguageModel.create({

            temperature,

            topK,

            expectedOutputLanguages: ['pt']

        });
    aiContext.session = session;
    const stream =
        await session.promptStreaming(

            question,

            {
                signal:
                    aiContext.abortController.signal
            }
        );
    // ========================================================
    // 🔄 TOKENS
    // ========================================================
    for await (const token of stream) {

        if (
            aiContext.abortController.signal.aborted
        ) {
            break;
        }

        yield token;
    }
}
async function checkRequirements() {

    const errors = [];

    const isChrome =
        !!window.chrome;

    if (!isChrome) {

        errors.push(
            '⚠️ Use Google Chrome.'
        );
    }
    if (!('LanguageModel' in self)) {

        errors.push(
            '⚠️ LanguageModel API não disponível.'
        );

        errors.push(
            'Ative as flags no chrome://flags'
        );

        return errors;
    }

    const availability =
        await LanguageModel.availability();

    console.log(
        'Availability:',
        availability
    );

    if (availability === 'unavailable') {

        errors.push(
            '⚠️ Modelo indisponível.'
        );
    }

    if (availability === 'downloading') {

        errors.push(
            '⚠️ Modelo está baixando.'
        );
    }

    if (availability === 'downloadable') {

        try {

            elements.output.textContent =
                'Baixando modelo...';
            const session =
                await LanguageModel.create({

                    expectedOutputLanguages: ['pt'],

                    monitor(m) {

                        m.addEventListener(
                            'downloadprogress',
                            (e) => {

                                const percent =
                                    (e.loaded / e.total) * 100;

                                console.log(
                                    `Download: ${percent.toFixed(0)}%`
                                );
                            }
                        );
                    }
                });

            await session.prompt('Hello');

            session.destroy();

        } catch (error) {

            console.error(error);

            errors.push(
                `Erro ao baixar modelo: ${error.message}`
            );
        }
    }
    return errors.length
        ? errors
        : null;
}

(async function main() {

    // ========================================================
    // 📅 Ano atual
    // ========================================================
    elements.year.textContent =
        new Date().getFullYear();

    const errors =
        await checkRequirements();

    if (errors) {

        elements.output.innerHTML =
            errors.join('<br>');

        elements.button.disabled = true;

        return;
    }

    const defaultTemperature = 1;
    const maxTemperature = 2;

    const defaultTopK = 3;
    const maxTopK = 128;
    // ========================================================
    // 🌡️ Temperatura
    // ========================================================
    elements.temperature.min = 0;
    elements.temperature.max = maxTemperature;
    elements.temperature.value =
        defaultTemperature;

    elements.temperatureValue.textContent =
        defaultTemperature;
    // ========================================================
    // 🔝 TOP-K
    // ========================================================
    elements.topK.min = 1;
    elements.topK.max = maxTopK;
    elements.topK.value =
        defaultTopK;

    elements.topKValue.textContent =
        defaultTopK;

    setupEventListeners();

})();