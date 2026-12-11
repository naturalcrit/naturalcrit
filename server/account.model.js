import mongoose from 'mongoose';
import _        from 'lodash';
import nconf    from 'nconf';
import jwt      from 'jwt-simple';
import bcrypt   from 'bcrypt';

const SALT_WORK_FACTOR = 10;

const AccountSchema = mongoose.Schema({
	username           : { type: String, required: true, unique: true },
	password           : { type: String, required: false },
	createdAt     		   : { type: Date, default: Date.now, index: true },
	googleId           : String,
	googleAccessToken  : String,
	googleRefreshToken : String,
}, { versionKey: false });

AccountSchema.pre('save', async function () {
	try {
		const account = this;
		console.log(account);
		if (account.isModified('password')) {
			const salt = await bcrypt.genSalt(SALT_WORK_FACTOR);
			account.password = await bcrypt.hash(account.password, salt);
		}
	} catch (err) {
		throw ({ ok: false, msg: 'Error generating password hash' });
	}
});

AccountSchema.statics.login = async function (username, pass) {
	const BadLogin = { ok: false, msg: 'Invalid username and password combination.', status: 401 };
	const user = await this.getUser(username);
	if (!user) throw BadLogin;

	const isMatch = await user.checkPassword(pass);
	if (!isMatch) throw BadLogin;

	return user.getJWT();
};

AccountSchema.statics.signup = async function (username, pass) {
	const user = await this.getUser(username);
	if (user) throw { ok: false, msg: 'User with that name already exists', status: 400 };

	const newUser = await this.makeUser(username, pass);
	return newUser.getJWT();
};

AccountSchema.statics.makeUser = async function (username, password) {
	const newAccount = new this({ username, password });
	try {
		await newAccount.save();
		return newAccount;
	} catch (err) {
		throw { ok: false, msg: 'Issue creating new account', error: err };
	}
};

AccountSchema.statics.getUser = async function (username) {
	const users = await this.find({ username });
	if (!users || users.length === 0) return false;
	return users[0];
};

AccountSchema.methods.checkPassword = async function (candidatePassword) {
	return bcrypt.compareSync(candidatePassword, this.password);
};

AccountSchema.methods.removeUser = async function() {
    try {
        return await this.model('Account').deleteOne({ _id: this._id });
    } catch (err) {
        throw { ok: false, msg: 'Failed to remove account', error: err };
    }
};

AccountSchema.methods.getJWT = function () {
	const payload = this.toJSON();
	payload.issued = new Date();

	delete payload.password;
	delete payload._id;

	return jwt.encode(payload, nconf.get('secret'));
};

const Account = mongoose.model('Account', AccountSchema);

export default Account;
export { AccountSchema };