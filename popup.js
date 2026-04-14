// Popup script for X-Tweet Deleter - UI Bot Version

const startBtn = document.getElementById('start-btn');
const statusText = document.getElementById('status-text');
const progressFill = document.getElementById('progress-fill');
const statsDiv = document.getElementById('stats');

const deleteTweetsCb = document.getElementById('delete-tweets');
const deleteRepliesCb = document.getElementById('delete-replies');
const deleteLikesCb = document.getElementById('delete-likes');
const speedSelect = document.getElementById('speed');

// Запрашиваем текущий статус у активной вкладки
chrome.tabs.query({ active: true, currentWindow: true }, (tabs) => {
  const tab = tabs[0];
  if (tab.url.includes('x.com') || tab.url.includes('twitter.com')) {
    chrome.tabs.sendMessage(tab.id, { action: 'getStatus' }, (response) => {
      if (response && response.isRunning !== undefined) {
        updateUI(response);
      }
    });
  }
});

startBtn.addEventListener('click', async () => {
  const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
  
  // Если процесс уже запущен, останавливаем его
  if (startBtn.innerText === 'Остановить') {
    chrome.storage.local.set({ botState: { isRunning: false } });
    chrome.tabs.sendMessage(tab.id, { action: 'stop' });
    updateUI({ isRunning: false, stats: { deleted: 0 } });
    return;
  }

  const config = {
    tweets: deleteTweetsCb.checked,
    replies: deleteRepliesCb.checked,
    likes: deleteLikesCb.checked,
    speed: speedSelect.value
  };

  if (!config.tweets && !config.replies && !config.likes) {
    alert('Выберите хотя бы один пункт для удаления');
    return;
  }

  const initialState = {
    isRunning: true,
    config: config,
    stage: config.tweets ? 'tweets' : (config.replies ? 'replies' : 'likes'),
    stats: { deleted: 0, errors: 0 }
  };

  // Сохраняем состояние в память браузера, чтобы оно не сбрасывалось при обновлении страницы
  chrome.storage.local.set({ botState: initialState }, () => {
    if (!tab.url.includes('x.com') && !tab.url.includes('twitter.com')) {
      chrome.tabs.update(tab.id, { url: 'https://x.com/' });
    } else {
      chrome.tabs.reload(tab.id);
    }
    // Закрываем попап, скрипт на странице все сделает сам
    window.close(); 
  });
});

chrome.runtime.onMessage.addListener((message) => {
  if (message.action === 'statusUpdate') {
    updateUI(message.state);
  } else if (message.action === 'updateStatus') {
    statusText.innerText = message.text;
  }
});

function updateUI(state) {
  const isRunning = state.isRunning;
  startBtn.innerText = isRunning ? 'Остановить' : 'Запустить';
  startBtn.style.backgroundColor = isRunning ? '#f4212e' : '';

  if (state.stats) {
    statsDiv.innerText = `Удалено: ${state.stats.deleted}`;
    const progress = (state.stats.deleted % 20) * 5; 
    progressFill.style.width = isRunning ? `${progress || 5}%` : '0%';
  }
}
