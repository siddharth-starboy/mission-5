const inputField = document.getElementById('chatbot-input');
const sendBtn = document.getElementById('chatbot-send');
const messagesContainer = document.getElementById('chatbot-messages');

const responses = [
  {
    pattern: /\[TOPIC_1\]/i,
    answer: "[ANSWER_1]"
  }
];

function addMessage(text, sender) {
  const msgDiv = document.createElement('div');
  msgDiv.classList.add('chat-msg');
  
  if (sender === 'user') {
    msgDiv.classList.add('msg-user');
  } else {
    msgDiv.classList.add('msg-bot');
  }
  
  msgDiv.textContent = text;
  messagesContainer.appendChild(msgDiv);
  messagesContainer.scrollTop = messagesContainer.scrollHeight;
}

function handleSend() {
  const text = inputField.value.trim();
  if (!text) return;
  
  addMessage(text, 'user');
  inputField.value = '';
  
  // Simulated small delay for bot reply
  setTimeout(() => {
    let botReply = "I'm not sure about that yet, but I'm learning more every day.";
    
    for (const res of responses) {
      if (res.pattern.test(text)) {
        botReply = res.answer;
        break;
      }
    }
    
    addMessage(botReply, 'bot');
  }, 300);
}

sendBtn.addEventListener('click', handleSend);
inputField.addEventListener('keypress', (e) => {
  if (e.key === 'Enter') {
    handleSend();
  }
});
