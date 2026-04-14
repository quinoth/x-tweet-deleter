// Content script for X-Tweet Deleter - Robust UI Bot Version

let state = {
  isRunning: false,
  config: { tweets: true, replies: false, likes: true, speed: 'normal' },
  stage: 'idle',
  stats: { deleted: 0, errors: 0 }
};

const SLEEP_TIMES = {
  safe: [4000, 8000],
  normal: [2000, 4000],
  fast: [1000, 2000]
};

// Слушаем команды от всплывающего окна
chrome.runtime.onMessage.addListener((message, sender, sendResponse) => {
  if (message.action === 'stop') {
    stopBot();
    sendResponse({ status: 'stopped' });
  } else if (message.action === 'getStatus') {
    sendResponse(state);
  }
});

// Проверяем, нужно ли авто-запуститься при загрузке страницы
chrome.storage.local.get(['botState'], (data) => {
  if (data.botState && data.botState.isRunning) {
    state = data.botState;
    // Ждем пару секунд, пока X.com отрендерит интерфейс React
    setTimeout(runBot, 3000);
  }
});

async function saveState() {
  return new Promise(resolve => {
    chrome.storage.local.set({ botState: state }, resolve);
  });
}

function stopBot() {
  state.isRunning = false;
  state.stage = 'idle';
  saveState();
  updateStatus('Остановлено пользователем.');
  broadcastStatus();
}

function updateStatus(text) {
  console.log('X-Tweet Deleter:', text);
  chrome.runtime.sendMessage({ action: 'updateStatus', text }).catch(() => {});
}

function broadcastStatus() {
  chrome.runtime.sendMessage({ action: 'statusUpdate', state }).catch(() => {});
}

function sleep(ms) {
  return new Promise(resolve => setTimeout(resolve, ms));
}

function getRandomDelay() {
  const range = SLEEP_TIMES[state.config.speed] || SLEEP_TIMES.normal;
  return Math.floor(Math.random() * (range[1] - range[0] + 1)) + range[0];
}

// Функция для надежного поиска элемента на странице (иногда X.com долго грузится)
async function waitForElement(selector, timeout = 15000) {
  const start = Date.now();
  while (Date.now() - start < timeout) {
    const el = document.querySelector(selector);
    if (el) return el;
    await sleep(500);
  }
  return null;
}

// Получаем имя пользователя из кнопки "Профиль" на боковой панели
async function getUsername() {
  const profileLink = await waitForElement('a[data-testid="AppTabBar_Profile_Link"]', 15000);
  if (profileLink) {
    const href = profileLink.getAttribute('href');
    return href.split('/')[1]; // Возвращает имя пользователя без слэша (например, 'elonmusk')
  }
  return null;
}

// Вспомогательная функция, чтобы закрыть меню твита, если кнопки "Удалить" нет
function closeMenus() {
  document.dispatchEvent(new KeyboardEvent('keydown', { bubbles: true, cancelable: true, keyCode: 27, key: 'Escape' }));
  const overlay = document.querySelector('div[style*="position: fixed"][style*="z-index: 50"]');
  if (overlay) overlay.click();
}

async function runBot() {
  updateStatus('Запуск бота...');
  
  const username = await getUsername();
  if (!username) {
    updateStatus('Ошибка: Не удалось загрузить интерфейс. Вы авторизованы?');
    stopBot();
    return;
  }

  updateStatus(`Рабочий профиль: @${username}`);

  // ФАЗА 1: Твиты и Репосты
  if (state.stage === 'tweets') {
    const targetUrl = `/${username}`;
    if (window.location.pathname.toLowerCase() !== targetUrl.toLowerCase()) {
      updateStatus('Переходим в профиль для очистки твитов...');
      window.location.href = targetUrl;
      return; // Скрипт перезапустится на новой странице благодаря памяти в storage
    }
    
    await processTimeline('tweets', username);
    
    if (!state.isRunning) return;

    if (state.config.replies) {
      state.stage = 'replies';
      await saveState();
      window.location.href = `/${username}/with_replies`;
      return;
    } else if (state.config.likes) {
      state.stage = 'likes';
      await saveState();
      window.location.href = `/${username}/likes`;
      return;
    } else {
      updateStatus('Готово! Твиты и репосты удалены.');
      stopBot();
      return;
    }
  }

  // ФАЗА 1.5: Ответы
  if (state.stage === 'replies') {
    const targetUrl = `/${username}/with_replies`;
    if (window.location.pathname.toLowerCase() !== targetUrl.toLowerCase()) {
      updateStatus('Переходим в раздел ответов...');
      window.location.href = targetUrl;
      return;
    }

    await processTimeline('replies', username);

    if (!state.isRunning) return;

    if (state.config.likes) {
      state.stage = 'likes';
      await saveState();
      window.location.href = `/${username}/likes`;
      return;
    } else {
      updateStatus('Готово! Ответы удалены.');
      stopBot();
      return;
    }
  }

  // ФАЗА 2: Лайки
  if (state.stage === 'likes') {
    const targetUrl = `/${username}/likes`;
    if (window.location.pathname.toLowerCase() !== targetUrl.toLowerCase()) {
      updateStatus('Переходим в раздел лайков...');
      window.location.href = targetUrl;
      return;
    }

    await processTimeline('likes', username);

    if (!state.isRunning) return;

    updateStatus('Готово! Ваш профиль полностью очищен.');
    stopBot();
  }
}

async function processTimeline(mode, username) {
  let consecutiveEmptyScrolls = 0;
  
  if (mode === 'tweets') {
    updateStatus('Удаляем твиты и репосты...');
  } else if (mode === 'replies') {
    updateStatus('Удаляем ответы...');
  } else if (mode === 'likes') {
    updateStatus('Снимаем лайки...');
  }

  while (state.isRunning) {
    // Получаем список всех видимых твитов
    const articles = Array.from(document.querySelectorAll('article[data-testid="tweet"]'));
    let processedAny = false;

    for (const article of articles) {
      if (!state.isRunning) break;
      
      // Если мы уже обрабатывали этот твит, пропускаем
      if (article.getAttribute('data-gemini-processed')) continue;
      
      // Если элемент исчез из DOM (из-за скролла), пропускаем
      if (!document.contains(article)) continue;

      article.setAttribute('data-gemini-processed', 'true');
      
      // Скроллим к твиту, чтобы подгрузились нужные элементы (ленивая загрузка X.com)
      article.scrollIntoView({ behavior: 'smooth', block: 'center' });
      await sleep(500);

      if (mode === 'likes') {
        const unlikeBtn = article.querySelector('[data-testid="unlike"]');
        if (unlikeBtn) {
          updateStatus('Снимаем лайк...');
          unlikeBtn.click();
          state.stats.deleted++;
          await saveState();
          broadcastStatus();
          processedAny = true;
          await sleep(getRandomDelay());
        }
      } 
      else if (mode === 'tweets' || mode === 'replies') {
        let actionTaken = false;

        // 1. Проверяем, это РЕПОСТ? Если да — отменяем.
        const unretweetBtn = article.querySelector('[data-testid="unretweet"]');
        if (unretweetBtn) {
          updateStatus('Удаляем репост...');
          unretweetBtn.click();
          await sleep(1000);
          
          const confirmBtn = document.querySelector('[data-testid="unretweetConfirm"]');
          if (confirmBtn) {
            confirmBtn.click();
            state.stats.deleted++;
            await saveState();
            broadcastStatus();
            processedAny = true;
            actionTaken = true;
            await sleep(getRandomDelay());
          } else {
            closeMenus();
            await sleep(500);
          }
        }

        if (actionTaken) continue; // Переходим к следующему

        // 2. Проверяем, это ВАШ СОБСТВЕННЫЙ ТВИТ/ОТВЕТ?
        const userNameDiv = article.querySelector('[data-testid="User-Name"]');
        const isOwnTweet = userNameDiv && userNameDiv.innerHTML.toLowerCase().includes(`href="/${username.toLowerCase()}"`);
        
        if (isOwnTweet) {
          const caretBtn = article.querySelector('[data-testid="caret"]'); // Кнопка меню твита (три точки)
          if (caretBtn) {
            caretBtn.click();
            await sleep(1000);
            
            // Ищем пункт "Удалить" в выпавшем меню
            const menuItems = document.querySelectorAll('[role="menuitem"]');
            let deleteBtn = null;
            for (const item of menuItems) {
               const text = item.textContent.toLowerCase();
               if (text.includes('delete') || text.includes('удалить')) {
                 deleteBtn = item;
                 break;
               }
            }

            if (deleteBtn) {
              updateStatus(mode === 'replies' ? 'Удаляем ваш ответ...' : 'Удаляем ваш твит...');
              deleteBtn.click();
              await sleep(1000);
              
              // Подтверждаем удаление во всплывающем окне
              const confirmDialogBtn = document.querySelector('[data-testid="confirmationSheetConfirm"]');
              if (confirmDialogBtn) {
                confirmDialogBtn.click();
                state.stats.deleted++;
                await saveState();
                broadcastStatus();
                processedAny = true;
                await sleep(getRandomDelay());
              } else {
                closeMenus();
              }
            } else {
              // Это может быть закрепленный твит без возможности удаления прямо отсюда, или реклама
              closeMenus();
              await sleep(500);
            }
          }
        }
      }
    }

    // Если на экране не нашлось ничего для удаления, скроллим вниз
    if (!processedAny) {
      updateStatus('Прокручиваем ленту вниз...');
      window.scrollBy(0, 1500);
      await sleep(2500); // Даем время на подгрузку
      consecutiveEmptyScrolls++;
      
      // Если мы 5 раз прокрутили вниз и ничего не нашли, значит дошли до самого конца ленты
      if (consecutiveEmptyScrolls >= 5) {
         updateStatus('Достигнут конец ленты.');
         break;
      }
    } else {
      consecutiveEmptyScrolls = 0; // Сбрасываем счетчик прокруток
    }
  }
}
