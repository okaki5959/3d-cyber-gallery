import { SoundManager } from './sound.js';

export function setupUI({ interactableObjects, artworksData, state, updateLayoutFn, handleObjectClick }) {
    const menuBtn = document.getElementById('menu-btn');
    const menuOverlay = document.getElementById('menu-overlay');
    const closeBtn = document.getElementById('close-btn');
    const thumbGrid = document.getElementById('thumb-grid');
    const modal = document.getElementById('modal');
    const modalClose = document.getElementById('modal-close');
    const layoutBtns = document.querySelectorAll('.layout-btn');
    const hintEl = document.getElementById('interaction-hint');
    const loopRange = artworksData.length;

    // サムネイルメニュー生成
    for (let i = 1; i <= loopRange; i++) {
        const data = artworksData[i - 1];
        const div = document.createElement('div');
        div.className = 'thumb-item';
        div.innerHTML = `
            <img src="${data.imageUrl}" loading="lazy" alt="${data.title}">
            <div class="thumb-number">${i}</div>
        `;
        div.addEventListener('click', (e) => {
            e.stopPropagation();
            onMenuSelect(i);
        });
        thumbGrid.appendChild(div);
    }

    // メニュー開閉
    menuBtn.addEventListener('click', (e) => {
        e.stopPropagation();
        menuOverlay.classList.add('active');
        state.recordInteraction();
    });

    closeBtn.addEventListener('click', (e) => {
        e.stopPropagation();
        menuOverlay.classList.remove('active');
        state.recordInteraction();
    });

    // モーダル閉じる
    modalClose.addEventListener('click', (e) => {
        e.stopPropagation();
        closeModal();
        state.recordInteraction();
    });

    modal.addEventListener('click', (e) => {
        if (e.target === modal) {
            closeModal();
            state.recordInteraction();
        }
    });

    // レイアウトボタン
    layoutBtns.forEach(btn => {
        btn.addEventListener('click', (e) => {
            e.stopPropagation();
            const layout = btn.dataset.layout;
            if (state.currentLayout !== layout) {
                SoundManager.playTransition();
            }
            updateLayoutFn(layout, 1.5);
            state.recordInteraction();
        });
    });

    function closeModal() {
        modal.classList.remove('active');
        if (hintEl) hintEl.classList.remove('active');
        SoundManager.playCancel();
    }

    function onMenuSelect(id) {
        const targetMesh = interactableObjects.find(obj => obj.userData.id === id);
        if (targetMesh) {
            menuOverlay.classList.remove('active');
            setTimeout(() => handleObjectClick(targetMesh), 300);
        }
    }
}
