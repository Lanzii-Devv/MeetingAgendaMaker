// backend/services/aiServices.js
const Groq = require('groq-sdk');

// Initialize Groq
let groq = null;
if (process.env.GROQ_API_KEY) {
  groq = new Groq({ apiKey: process.env.GROQ_API_KEY });
  console.log('[AI Service] Groq AI initialized (30 req/min free)');
}

const generateAgendaWithAI = async (topic, attendees, duration) => {
  // Use Groq if available
  if (groq) {
    try {
      console.log('[AI Service] Generating with Groq...');
      
      const completion = await groq.chat.completions.create({
        messages: [
          {
            role: 'system',
            content: 'You are a professional meeting facilitator. Create detailed, structured meeting agendas with emojis, time slots, and action items.'
          },
          {
            role: 'user',
            content: `Create a detailed meeting agenda for:
Topic: ${topic}
Attendees: ${attendees}
Duration: ${duration}

Create a professional agenda with:
- Title header with emojis
- Time slots based on ${duration}
- Clear discussion points for each section
- Action items section with assignees
- Preparation notes for attendees

Format nicely with line breaks and make it look professional.`
          }
        ],
        model: 'llama-3.3-70b-versatile',
        temperature: 0.7,
        max_tokens: 1500,
      });
      
      const agenda = completion.choices[0].message.content;
      console.log('[AI Service] ✅ Groq success!');
      return agenda;
      
    } catch (error) {
      console.log('[AI Service] Groq failed:', error.message);
      console.log('[AI Service] Falling back to mock generator');
      return generateMockAgenda(topic, attendees, duration);
    }
  }
  
  // No API key, use mock
  console.log('[AI Service] No Groq API key, using mock generator');
  return generateMockAgenda(topic, attendees, duration);
};

// Keep your existing generateMockAgenda function here (unchanged)
const generateMockAgenda = (topic, attendees, duration) => {
  let totalMinutes = 60;
  if (duration.includes('30')) totalMinutes = 30;
  else if (duration.includes('45')) totalMinutes = 45;
  else if (duration.includes('90') || duration.includes('1.5')) totalMinutes = 90;
  else if (duration.includes('2')) totalMinutes = 120;
  
  const startHour = 9;
  const formatTime = (minutes) => {
    const hour = startHour + Math.floor(minutes / 60);
    const min = minutes % 60;
    return `${hour}:${min.toString().padStart(2, '0')}`;
  };
  
  let agendaItems = [];
  
  if (totalMinutes <= 30) {
    agendaItems = [
      { time: '0-5', title: 'Opening & Welcome', desc: 'Quick introductions, meeting objectives' },
      { time: '5-25', title: `Main Discussion: ${topic}`, desc: 'Key updates, decisions needed' },
      { time: '25-28', title: 'Action Items', desc: 'Assign tasks and deadlines' },
      { time: '28-30', title: 'Closing', desc: 'Summary and next steps' }
    ];
  } else if (totalMinutes <= 60) {
    agendaItems = [
      { time: '0-5', title: 'Opening & Welcome', desc: 'Introductions, review agenda' },
      { time: '5-15', title: 'Review of Previous Items', desc: 'Follow up on past action items' },
      { time: '15-45', title: `Main Discussion: ${topic}`, desc: 'Deep dive into key topics, decisions' },
      { time: '45-55', title: 'Open Discussion', desc: 'Q&A, team input' },
      { time: '55-58', title: 'Action Items', desc: 'Assign owners and deadlines' },
      { time: '58-60', title: 'Closing', desc: 'Wrap up and next steps' }
    ];
  } else {
    agendaItems = [
      { time: '0-10', title: 'Opening & Welcome', desc: 'Introductions, agenda overview' },
      { time: '10-25', title: 'Previous Action Items', desc: 'Review progress, blockers' },
      { time: '25-70', title: `Main Discussion: ${topic}`, desc: 'Detailed discussion, presentations' },
      { time: '70-80', title: 'Break', desc: '10 minute break' },
      { time: '80-105', title: 'Continued Discussion', desc: 'Final decisions, clarifications' },
      { time: '105-115', title: 'Action Items', desc: 'Assign tasks, set deadlines' },
      { time: '115-120', title: 'Closing', desc: 'Summary, next meeting' }
    ];
  }
  
  return `📋 MEETING AGENDA: ${topic}
━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
👥 Attendees: ${attendees}
⏱ Duration: ${duration}
📅 Date: ${new Date().toLocaleDateString('en-US', { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' })}
━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━

${agendaItems.map(item => {
  const [start, end] = item.time.split('-');
  return `[${formatTime(parseInt(start))} - ${formatTime(parseInt(end))}] ${item.title}
   → ${item.desc}`;
}).join('\n\n')}

━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
✅ ACTION ITEMS:
• [ ] Follow up on key decisions from ${topic}
• [ ] Share meeting notes with all attendees
• [ ] Schedule next meeting if needed
• [ ] Assign owners for each action item

💡 PREPARATION:
• Come prepared with updates on your areas
• Review relevant documents before meeting
• Add discussion topics in advance

━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
✨ Generated by Meeting Agenda Maker`;

};

module.exports = {
  generateAgendaWithAI,
  generateMockAgenda
};