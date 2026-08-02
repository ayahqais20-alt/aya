import express from 'express';
import serverless from 'serverless-http';

const app = express();

app.use(express.json());

const router = express.Router();

router.post('/users/sync', async (req, res) => {
  try {
    console.log('Syncing user data:', req.body);
    return res.status(200).json({ 
      success: true, 
      message: 'User synced successfully' 
    });
  } catch (error) {
    console.error('Sync error:', error);
    return res.status(500).json({ 
      error: 'Failed to sync user' 
    });
  }
});

app.use('/api', router);
app.use('/', router);

export const handler = serverless(app);
