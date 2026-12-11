import React, { useState } from 'react';

import AccountActions from '../account.actions.js';
import NaturalCritIcon from '../../assets/svg/naturalcritLogo.jsx';
import AuthForm from '../loginPage/authForm.jsx';

import './accountPage.less';

const AccountPage = ({ user })=>{
	const [showRenameForm, setShowRenameForm] = useState(false);
	const [showDeleteForm, setShowDeleteForm] = useState(false);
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

	const handleDelete = (username, password) => {
		if (!confirm('Are you sure you want to delete your account?')) return Promise.reject('User canceled delete');

		setProcessing(true);
		setErrors(null);

		return AccountActions.delete(username, password)
			.then(() => {
				setProcessing(false);
				setErrors(null);
				setShowDeleteForm(false);
			})
			.catch((err) => {
				console.log(err);
				localStorage.setItem('errors', JSON.stringify(err)); // Store error in localStorage
				setProcessing(false);
				setErrors(err);
				return Promise.reject(err);
			});
	};

	return (
		<div className='page accountPage'>
			<NaturalCritIcon />
			<div className='details'>
				<h1>Account Page</h1>
				<br />
				<p>
					<b>Username:</b> {props.user.username}
					<br />
				</p>
				<br />
				<button
					className='logout'
					onClick={handleLogout}>
					Log Out
				</button>
				<button className='rename' onClick={() => setShowRenameForm(!showRenameForm)}>
					{showRenameForm ? 'Cancel rename' : 'Change my username'}
				</button>
				<button className='delete red' onClick={()=> setShowDeleteForm(!showDeleteForm)}>
					{showDeleteForm ? 'Cancel deletion' : 'Delete my account'}
				</button>
				<br />
				<br />
				{showRenameForm && <AuthForm onSubmit={handleRename} onCheckUsername={AccountActions.checkUsername} buttonText='Rename account' />}
				{showDeleteForm && (
					<div>
						<h3>You need to relogin to delete your account</h3>
						<AuthForm  buttonText='Delete account' onSubmit={handleDelete} />
					</div>
				)}
			</div>
		</div>
	);
};
export default AccountPage;
