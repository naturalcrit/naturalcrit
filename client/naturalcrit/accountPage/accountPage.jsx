import React, { useState } from 'react';

import AccountActions from '../account.actions.js';
import NaturalCritIcon from '../../assets/svg/naturalcritLogo.jsx';
import AuthForm from '../loginPage/authForm.jsx';

import './accountPage.less';

const AccountPage = ({ user })=>{
	const [showRenameForm, setShowRenameForm] = useState(false);

	const handleRename = async (newUsername, password)=>{
		const regex = /^(?!.*@).{3,}$/;

		if (!regex.test(newUsername)) {
			throw new Error('Username must be at least 3 characters long and not include @!?.');
		}
		if (!confirm('Are you sure you want to rename your account?')) {
			return;
		}
		await AccountActions.rename(user.username, newUsername, password);
		setShowRenameForm(false);
	};

	const handleLogout = ()=>{
		if (!confirm('Are you sure you want to log out?')) return;
		AccountActions.removeSession();
		window.location.href = '/';
	};

	return <div className='page accountPage'>
			<NaturalCritIcon />
			<div className='details'>
				<h1>Account Page</h1>
				<br />
				<p>
					<b>Username:</b> {user.username}
				</p>
				<br />
				<button className='logout' onClick={handleLogout}>
					Log Out
				</button>
				<button className='rename' onClick={()=>setShowRenameForm(!showRenameForm)}>
					{showRenameForm ? 'Cancel rename' : 'Change my username'}
				</button>
				<br />
				<br />
				{showRenameForm && <AuthForm onSubmit={handleRename} onCheckUsername={AccountActions.checkUsername} buttonText='Rename account' />}
				<small>Upcoming features will include account deletion.</small>
			</div>
		</div>;
};

export default AccountPage;
