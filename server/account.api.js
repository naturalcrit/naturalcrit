import Account  from './account.model.js';
import token    from './token.js';
import passport from 'passport';
import './passport_setup.js';
import express  from 'express';
const router = express.Router();

router.post('/login', async (req, res)=>{
	try {
		const { user, pass } = req.body;
		const token = await Account.login(user, pass);
		res.json(token);
	} catch (err) {
		res.status(err.status || 500).json(err);
	}
});

router.post('/signup', async (req, res)=>{
	try {
		const { user, pass } = req.body;
		const token = await Account.signup(user, pass);
		res.json(token);
	} catch (err) {
		res.status(err.status || 500).json(err);
	}
});

router.post('/link', async (req, res)=>{
	try {
		const { username, user } = req.body;
		const localUser = await Account.findOne({ username });
		if (!localUser) throw { status: 404, msg: 'User not found' };

		// Add Google details to the user
		localUser.googleId = user.googleId;
		localUser.googleRefreshToken = user.googleRefreshToken;
		localUser.googleAccessToken = user.googleAccessToken;

		await localUser.save();

		console.log('Local user updated with Google Id:', localUser);
		res.json(localUser.getJWT());
	} catch (err) {
		res.status(err.status || 500).json(err);
	}
});

router.get('/user_exists/:username', async (req, res)=>{
	try {
		const { username } = req.params;
		if (!username) return res.json(false);

		const user = await Account.getUser(username);
		res.json(!!user);
	} catch (err) {
		console.error('Error:', err);
		res.status(err.status || 500).json(err);
	}
});

router.put('/rename', async (req, res)=>{
	try {
		const { username, newUsername } = req.body;

		const user = await Account.getUser(username);
		if (!user) return res.status(404).json({ error: 'User not found' });

		user.username = newUsername;
		await user.save();

		res.json(true);
	} catch (err) {
		console.error(err);
		res.status(500).json({ error: 'Internal Server Error' });
	}
});

// Google authentication route
router.get('/auth/google',
	passport.authenticate('google', {
		session    : false, // No session should be maintained on the server.
		scope      : ['profile', 'https://www.googleapis.com/auth/drive.file'], // Request user profile and Google Drive file access.
		accessType : 'offline', // Ensures refresh token is provided.
		prompt     : 'consent', // Forces user to select an account.
	})
);

// Google authentication redirect route
router.get('/auth/google/redirect',
	passport.authenticate('google', { session: false }),
	(req, res, next)=>{
		if (!req.user.username)
			return next();	// Stay on the page if we still need local sign-in

		const jwt = token.generateAccessToken(req, res);
		res.cookie('nc_session', jwt, {
			maxAge   : 1000 * 60 * 60 * 24 * 365, // 1 year
			path     : '/',
			sameSite : 'lax',
			domain   : process.env.NODE_ENV === 'production' ? '.naturalcrit.com' : 'localhost', // Set domain for the cookie.
		});

		res.redirect('/success');
	}
);
export default router;
