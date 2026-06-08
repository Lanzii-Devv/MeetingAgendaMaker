// backend/controllers/agendaController.js
const { generateAgendaWithAI } = require('../services/aiServices');

const generateAgenda = async (req, res) => {
  try {
    const { topic, attendees, duration } = req.body;
    
    // Validate input
    if (!topic || !attendees || !duration) {
      return res.status(400).json({ 
        success: false,
        error: 'Missing required fields: topic, attendees, duration' 
      });
    }
    
    console.log(`[Controller] Generating agenda for: ${topic}`);
    
    // Call the service function
    const agenda = await generateAgendaWithAI(topic, attendees, duration);
    
    // Send successful response
    res.json({ 
      success: true, 
      agenda,
      metadata: {
        topic,
        attendees,
        duration,
        generatedAt: new Date().toISOString()
      }
    });
    
  } catch (error) {
    console.error('[Controller] Error:', error);
    res.status(500).json({ 
      success: false,
      error: 'Failed to generate agenda',
      details: error.message 
    });
  }
};

const healthCheck = (req, res) => {
  res.json({ 
    status: 'OK', 
    message: 'Backend is running!',
    timestamp: new Date().toISOString()
  });
};

module.exports = {
  generateAgenda,
  healthCheck
};