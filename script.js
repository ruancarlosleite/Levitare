// Comportamentos opcionais das quatro páginas. O conteúdo vem do HTML.
// JS-01 | Menu compartilhado. A classe interactive ativa o botão do cabeçalho.
const menu = document.querySelector('.menu');
const toggle = menu.querySelector('.toggle');
const navigation = menu.querySelector('nav');
const hover = window.matchMedia('(any-hover: hover)');
const CLOSE_DELAY_MS = 300;
let closeTimer;
let openedByHover = false;

// Centraliza o estado visual e os atributos lidos por tecnologias assistivas.
function setMenu(open, viaHover = false) {
    clearTimeout(closeTimer);
    openedByHover = viaHover;
    navigation.hidden = !open;
    toggle.setAttribute('aria-expanded', String(open));
    toggle.setAttribute('aria-label', open ? 'Fechar menu' : 'Abrir menu');
}

// O CSS usa a navegação aberta em linha se o JavaScript estiver desativado.
setMenu(false);
menu.classList.add('interactive');

toggle.addEventListener('click', () => {
    // O primeiro clique fixa um painel que o mouse já abriu.
    setMenu(navigation.hidden || openedByHover);
});

menu.addEventListener('pointerenter', (event) => {
    clearTimeout(closeTimer);
    if (event.pointerType === 'mouse' && hover.matches && navigation.hidden) {
        setMenu(true, true);
    }
});

menu.addEventListener('pointerleave', () => {
    if (openedByHover && !navigation.contains(document.activeElement)) {
        closeTimer = setTimeout(() => setMenu(false), CLOSE_DELAY_MS);
    }
});

navigation.addEventListener('focusin', () => clearTimeout(closeTimer));
navigation.addEventListener('click', () => setMenu(false));

function closeOutside(event) {
    if (!navigation.hidden && !menu.contains(event.target)) {
        setMenu(false);
    }
}

document.addEventListener('click', closeOutside);
document.addEventListener('focusin', closeOutside);
document.addEventListener('keydown', (event) => {
    if (event.key === 'Escape' && !navigation.hidden) {
        setMenu(false);
        toggle.focus();
    }
});

// JS-02 | A foto principal e as duas vistas adicionais usam o mesmo diálogo.
const viewer = document.querySelector('dialog');
if (viewer && typeof viewer.showModal === 'function') {
    let photos = [];
    const image = viewer.querySelector('img');
    const [close, previous, next] = viewer.querySelectorAll('button');
    let current = 0;

    function showPhoto(index) {
        current = (index + photos.length) % photos.length;
        const source = photos[current].querySelector('img');
        image.src = source.src;
        image.alt = source.alt;
        viewer.querySelector('span').textContent = (current + 1) + ' de ' + photos.length;
    }

    // Cada figura reúne apenas as imagens do mesmo ambiente.
    document.querySelectorAll('.gallery button, .room-views a').forEach((link) => {
        link.addEventListener('click', (event) => {
            event.preventDefault();
            const group = link.closest('.gallery');
            photos = [...group.querySelectorAll('button, .room-views a')];
            viewer.querySelector('.photo-controls').hidden = photos.length === 1;
            showPhoto(photos.indexOf(link));
            viewer.showModal();
        });
    });
    close.addEventListener('click', () => viewer.close());
    previous.addEventListener('click', () => showPhoto(current - 1));
    next.addEventListener('click', () => showPhoto(current + 1));
    viewer.addEventListener('keydown', (event) => {
        if (event.key === 'ArrowLeft') showPhoto(current - 1);
        if (event.key === 'ArrowRight') showPhoto(current + 1);
    });
    viewer.addEventListener('click', (event) => {
        if (event.target === viewer) viewer.close();
    });
}

// JS-03 | Entrada ao rolar e preferência por movimento reduzido
// A abertura permanece visível de imediato. Cada bloco seguinte entra uma única vez.
function setupSectionEntrances() {
    const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
    if (reducedMotion.matches || !window.IntersectionObserver || !Element.prototype.animate) {
        return;
    }

    // A opacidade inicial vem do HTML/CSS normal. Só a animação temporária
    // altera a aparência de um bloco que já entrou na área visível.
    const entrances = new Set();
    const observer = new IntersectionObserver((entries) => {
        for (const entry of entries) {
            if (!entry.isIntersecting) {
                continue;
            }

            const block = entry.target;
            observer.unobserve(block);

            // Não ocultar elementos ao navegar pelo teclado ou por links internos.
            if (reducedMotion.matches || block.matches(':focus-within') || entry.boundingClientRect.top < 0) {
                continue;
            }

            const entrance = block.animate([
                { opacity: 0, transform: 'translateY(12px)' },
                { opacity: 1, transform: 'translateY(0)' }
            ], {
                duration: 550,
                delay: block.matches('.split > :nth-child(2)') ? 90 : 0,
                easing: 'ease-out',
                fill: 'backwards'
            });

            entrances.add(entrance);
            const release = () => entrances.delete(entrance);
            entrance.finished.then(release, release);
        }
    });

    // O CSS não interrompe animações criadas pela Web Animations API.
    function stopEntrances(event) {
        if (!event.matches) {
            return;
        }

        observer.disconnect();
        for (const entrance of entrances) {
            entrance.cancel();
        }
        entrances.clear();
    }

    reducedMotion.addEventListener('change', stopEntrances);

    document.querySelectorAll('main .split > *, main .reviews > .wrap').forEach((block) => {
        observer.observe(block);
    });
}

setupSectionEntrances();

// JS-04 | A seta aparece após a abertura. Quando um controle passa pelo
// canto direito, os atalhos sobem o suficiente para manter o toque livre.
const backTop = document.querySelector('.back-top');
const whatsapp = document.querySelector('.floating');
const targets = document.querySelectorAll(
    'main .btn, .session-price, .service dl, .room-views, footer summary'
);
const nearby = new Set();
let pending = false;

function placeShortcuts() {
    pending = false;
    backTop.hidden = window.scrollY < Math.min(420, window.innerHeight * .55);
    const edge = whatsapp.getBoundingClientRect().left;
    const bottom = window.innerHeight - parseFloat(getComputedStyle(whatsapp).bottom);
    const height = backTop.hidden ? 52 : 114;
    let offset = 0;

    for (const target of nearby) {
        const rect = target.getBoundingClientRect();
        if (rect.right > edge && rect.top < bottom && rect.bottom > bottom - height) {
            offset = Math.max(offset, bottom - rect.top + 8);
        }
    }

    const shift = 'translateY(-' + Math.min(offset, window.innerHeight * .35) + 'px)';
    backTop.style.transform = shift;
    whatsapp.style.transform = shift;
}

function scheduleShortcuts() {
    if (!pending) {
        pending = true;
        requestAnimationFrame(placeShortcuts);
    }
}

if ('IntersectionObserver' in window) {
    const observer = new IntersectionObserver((entries) => {
        for (const entry of entries) {
            if (entry.isIntersecting) nearby.add(entry.target);
            else nearby.delete(entry.target);
        }
        scheduleShortcuts();
    });
    targets.forEach((target) => observer.observe(target));
}

window.addEventListener('scroll', scheduleShortcuts, { passive: true });
window.addEventListener('resize', scheduleShortcuts);
placeShortcuts();
