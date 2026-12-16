import request from 'superagent';

const HBAPIBase =
	window.domain === 'localhost'
		? 'http://localhost:8000'
		: 'https://homebrewery.naturalcrit.com'

const AccountActions = {
	async authenticate(endpoint, data) {
		const res = await fetch(endpoint, {
			method  : 'POST',
			headers : { 'Content-Type': 'application/json' },
			body    : JSON.stringify(data)
		});

		const body = await res.json();
		if (!res.ok) throw body;

		AccountActions.createSession(body);
		return body;
	},
	
	async login(user, pass) {
		return AccountActions.authenticate('/login', { user, pass });
	},

	async signup(user, pass) {
		return AccountActions.authenticate('/signup', {user, pass });
	},

	async linkGoogle(username, pass, user) {
		return AccountActions.authenticate('/link', { username, pass, user });
	},

	validateUsername(username) {
		const regex = /^(?!.*@).{3,}$/;
		return regex.test(username);
	},

 	async checkUsername(username) {
		const res = await fetch(`/user_exists/${username}`);

		const body = await res.json();
		if (!res.ok) throw body;
		
		return body;
	},

	async rename(username, newUsername, password) {
		console.log('attempting rename');

		await AccountActions.login(username, password);

		const res = await fetch('/rename', {
			method  : 'PUT',
			headers : { 'Content-Type': 'application/json' },
			body    : JSON.stringify({ username, newUsername })
		});

		if (!res.ok) throw await res.text();

		console.log('correctly renamed, now relogging');

		AccountActions.removeSession();

		await AccountActions.login(newUsername, password);

		const remoteRes = await fetch(`${HBAPIBase}/api/user/rename`,
			{
				method      : 'PUT',
				credentials : 'include',
				headers     : { 'Content-Type': 'application/json' },
				body        : JSON.stringify({ username, newUsername })
			}
		);

		if (!remoteRes.ok) throw await remoteRes.text();

		const result = await remoteRes.json();
		window.location.reload();
		return result;
	},

	delete (username, password) {
		console.log('attempting delete');
		return AccountActions.login(username, password)
			.then(() =>
				request
					.del(`${HBAPIBase}/api/user/delete`)
					.withCredentials()
					.send({ username })
					.then(() =>
						request.del('/delete').send({ username }).then((res) => {
							AccountActions.removeSession();
							return res.body;
						})
					)
			);
	},	

	createSession (token) {
		const domain = window.domain === '.local.naturalcrit.com' ? 'localhost' : window.domain;
		document.cookie = `nc_session=${token}; max-age=${60 * 60 * 24 * 365}; path=/; samesite=lax;domain=${domain}`;
	},

	removeSession() {
		const domain = window.domain === '.local.naturalcrit.com' ? 'localhost' : window.domain;
		document.cookie = `nc_session=; expires=Thu, 01 Jan 1970 00:00:01 GMT; path=/; samesite=lax; domain=${domain}`;
	},
};

export default AccountActions;
