import './index.css';

const root = document.getElementById('app');

const config = {
  birthdayMessage: 'Happy Birthday, Beautiful! 💗',
  personalMessage: 'May your day be as beautiful as your smile. 💖',
  photoUrls: [
    'https://via.placeholder.com/300',
    'https://via.placeholder.com/300',
    'https://via.placeholder.com/300'
  ],
  musicFile: 'birthday-music.mp3'
};

let currentScreen = null;

function showScreen(name) {
  if (currentScreen) {
    // optional cleanup
  }
  currentScreen = screens[name]();
  root.innerHTML = '';
  root.appendChild(currentScreen);
}

// Blossom screen
function createBlossomScreen() {
  const div = document.createElement('div');
  div.className = 'blossom-screen';
  const blossom = document.createElement('div');
  blossom.className = 'blossom';
  blossom.addEventListener('click', () => {
    blossom.classList.add('animate-bloom');
    setTimeout(() => showScreen('flower'), 1500);
  });
  div.appendChild(blossom);
  for (let i = 0; i < 20; i++) {
    const p = document.createElement('div');
    p.className = 'particle';
    p.style.left = Math.random() * 100 + 'vw';
    p.style.top = Math.random() * 100 + 'vh';
    div.appendChild(p);
  }
  return div;
}

// Flower screen
function createFlowerScreen() {
  const div = document.createElement('div');
  div.className = 'flower-screen';
  const colors = ['#ff6b6b', '#ffa502', '#ffe66d', '#6b5b95', '#88b04b', '#f7cac9', '#92a8d1', '#955251'];
  for (let i = 0; i < 30; i++) {
    const flower = document.createElement('div');
    flower.className = 'flower';
    flower.style.background = colors[Math.floor(Math.random() * colors.length)];
    flower.style.left = Math.random() * 100 + 'vw';
    flower.style.top = Math.random() * 100 + 'vh';
    flower.style.animationDelay = Math.random * 2 + 's';
    div.appendChild(flower);
  }
  setTimeout(() => showScreen('hey'), 4000);
  return div;
}

// HEY!! screen
function createHeyScreen() {
  const div = document.createElement('div');
  div.className = 'hey-screen';
  const catImg = document.createElement('img');
  catImg.src = './assets/cat.png';
  catImg.alt = 'Cute cat';
  catImg.className = 'cat-img';
  div.appendChild(catImg);
  const heading = document.createElement('h1');
  heading.className = 'cursive';
  heading.textContent = 'HEY!!';
  div.appendChild(heading);
  const sub = document.createElement('p');
  sub.className = 'cursive';
  sub.textContent = 'I made something for you';
  div.appendChild(sub);
  const question = document.createElement('p');
  question.className = 'cursive';
  question.textContent = 'Do you wanna see?';
  div.appendChild(question);
  const btnYes = document.createElement('button');
  btnYes.className = 'btn btn-yes';
  btnYes.textContent = 'YES';
  btnYes.addEventListener('click', () => showScreen('main'));
  div.appendChild(btnYes);
  const btnNo = document.createElement('button');
  btnNo.className = 'btn btn-no';
  btnNo.textContent = 'NO';
  btnNo.addEventListener('click', () => showScreen('rejection'));
  div.appendChild(btnNo);
  return div;
}

// Rejection screen
function createRejectionScreen() {
  const div = document.createElement('div');
  div.className = 'rejection-screen';
  const catImg = document.createElement('img');
  catImg.src = './assets/angry_cat.png';
  catImg.alt = 'Angry cat';
  catImg.className = 'rejection-cat';
  div.appendChild(catImg);
  const heading = document.createElement('h1');
  heading.className = 'rejection-heading';
  heading.textContent = 'HOW DARE YOU';
  div.appendChild(heading);
  const goBackBtn = document.createElement('button');
  goBackBtn.className = 'btn btn-go-back';
  goBackBtn.textContent = 'Go back';
  goBackBtn.addEventListener('click', () => showScreen('hey'));
  div.appendChild(goBackBtn);
  return div;
}

// Main scroll‑based website
function createMainScreen() {
  const div = document.createElement('div');
  div.className = 'main-container';

  // Tree section
  const treeSection = document.createElement('section');
  treeSection.className = 'tree-section';
  const treeSvg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
  const trunk = document.createElementNS('http://www.w3.org/2000/svg', 'rect');
  trunk.setAttribute('x', '70');
  trunk.setAttribute('y', '250');
  trunk.setAttribute('width', '6');
  trunk.setAttribute('height', '50');
  trunk.setAttribute('fill', '#ffb6c1');
  treeSvg.appendChild(trunk);
  const branchesGroup = document.createElementNS('http://www.w3.org/2000/svg', 'g');
  treeSvg.appendChild(branchesGroup);
  treeSection.appendChild(treeSvg);
  div.appendChild(treeSection);

  // Intersection observer for tree growth
  const observer = new IntersectionObserver((entries) => {
    entries.forEach(entry => {
      if (entry.isIntersecting) {
        treeSection.classList.add('grow');
      }
    });
  }, { threshold: 0.5 });
  observer.observe(treeSection);

  // Birthday message
  const messageSection = document.createElement('section');
  messageSection.className = 'message-section';
  const msgDiv = document.createElement('div');
  msgDiv.className = 'cursive';
  msgDiv.innerHTML = `<h2>${config.birthdayMessage}</h2><p>${config.personalMessage}</p>`;
  messageSection.appendChild(msgDiv);
  div.appendChild(messageSection);

  // Photo gallery
  const gallerySection = document.createElement('section');
  gallerySection.className = 'gallery-section';
  const gallery = document.createElement('div');
  gallery.className = 'gallery';
  config.photoUrls.forEach(src => {
    const card = document.createElement('div');
    card.className = 'card';
    const img = document.createElement('img');
    img.src = src;
    img.alt = 'Photo';
    img.style.width = '100%';
    img.style.borderRadius = '8px';
    card.appendChild(img);
    gallery.appendChild(card);
  });
  gallerySection.appendChild(gallery);
  div.appendChild(gallerySection);

  // Music player
  const musicSection = document.createElement('section');
  musicSection.className = 'music-section';
  const musicDiv = document.createElement('div');
  musicDiv.className = 'music-player';
  const audio = document.createElement('audio');
  audio.src = './assets/birthday-music.mp3';
  audio.controls = true;
  const playBtn = document.createElement('button');
  playBtn.className = 'btn';
  playBtn.textContent = 'Play';
  playBtn.addEventListener('click', () => {
    if (audio.paused) {
      audio.play();
      playBtn.textContent = 'Pause';
    } else {
      audio.pause();
      playBtn.textContent = 'Play';
    }
  });
  const muteBtn = document.createElement('button');
  muteBtn.className = 'btn';
  muteBtn.textContent = 'Mute';
  muteBtn.addEventListener('click', () => {
    audio.muted = !audio.muted;
    muteBtn.textContent = audio.muted ? 'Unmute' : 'Mute';
  });
  musicDiv.appendChild(audio);
  musicDiv.appendChild(playBtn);
  musicDiv.appendChild(muteBtn);
  musicSection.appendChild(musicDiv);
  div.appendChild(musicSection);

  // Extra surprises (floating hearts)
  const extraSection = document.createElement('section');
  extraSection.className = 'extra-section';
  for (let i = 0; i < 10; i++) {
    const heart = document.createElement('div');
    heart.className = 'particle';
    heart.style.width = '10px';
    heart.style.height = '10px';
    heart.style.background = 'red';
    heart.style.left = Math.random() * 100 + 'vw';
    heart.style.top = Math.random() * 100 + 'vh';
    heart.style.animation = 'float 8s linear infinite';
    extraSection.appendChild(heart);
  }
  div.appendChild(extraSection);

  // Final screen
  const finalSection = document.createElement('section');
  finalSection.className = 'final-screen';
  const finalDiv = document.createElement('div');
  finalDiv.className = 'cursive';
  finalDiv.innerHTML = '<h2>May your day be as beautiful as your smile. 💖</h2>';
  finalSection.appendChild(finalDiv);
  div.appendChild(finalSection);

  // Back to top button
  const backBtn = document.createElement('button');
  backBtn.id = 'back-to-top';
  backBtn.className = 'btn';
  backBtn.textContent = '↑';
  backBtn.addEventListener('click', () => {
    window.scrollTo({ top: 0, behavior: 'smooth' });
  });
  div.appendChild(backBtn);

  return div;
}

// Initialize
showScreen('blossom');
