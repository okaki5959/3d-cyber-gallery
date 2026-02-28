import { CONFIG } from './config.js';

const IDLE_SEQUENCE = [
    { layout: 'cylinder' },
    { layout: 'cascade' },
    { layout: 'sphere' },
    { layout: 'spiral' },
];

export function setupIdleMode({ state, updateLayoutFn }) {
    let animationSequence = null;

    state.recordInteraction = () => {
        state.lastInteractionTime = Date.now();

        if (state.isIdleMode) {
            state.isIdleMode = false;
            if (animationSequence) {
                clearTimeout(animationSequence);
                animationSequence = null;
            }
            updateLayoutFn('spiral', 1.0);
        }
    };

    function runIdleSequence(step) {
        if (!state.isIdleMode) return;

        const currentStep = IDLE_SEQUENCE[step % IDLE_SEQUENCE.length];
        updateLayoutFn(currentStep.layout, CONFIG.transitionDuration / 1000);

        animationSequence = setTimeout(
            () => runIdleSequence(step + 1),
            CONFIG.transitionDuration + CONFIG.displayDuration
        );
    }

    setInterval(() => {
        if (!state.isIdleMode) {
            const elapsed = Date.now() - state.lastInteractionTime;
            if (elapsed > CONFIG.idleThreshold) {
                state.isIdleMode = true;
                runIdleSequence(0);
            }
        }
    }, 1000);
}
