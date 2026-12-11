import React, { useEffect, useRef, useState } from 'react';

import './authForm.less';

const AuthForm = ({ onSubmit = async () => {}, onCheckUsername, user = null, buttonText = 'Submit' }) => {
	const [username, setUsername] = useState(user?.username || '');
	const [password, setPassword] = useState('');
	const [visible, setVisible] = useState(false);
	const [processing, setProcessing] = useState(false);
	const [checkingUsername, setCheckingUsername] = useState(false);
	const [usernameExists, setUsernameExists] = useState(false);
	const [errors, setErrors] = useState(null);

	const debounceRef = useRef(null);
	const requestRef = useRef(0);

	useEffect(() => {
		if (!onCheckUsername || !username.trim()) {
			setCheckingUsername(false);
			setUsernameExists(false);
			return;
		}
		const requestId = ++requestRef.current;

		setCheckingUsername(true);
		setUsernameExists(false);

		clearTimeout(debounceRef.current);

		debounceRef.current = setTimeout(async () => {
			try {
				const exists = await onCheckUsername(username.trim());

				if (requestId === requestRef.current) {
					setUsernameExists(!!exists);
				}
			} catch (err) {
				if (requestId === requestRef.current) {
					setErrors(err);
				}
			} finally {
				if (requestId === requestRef.current) {
					setCheckingUsername(false);
				}
			}
		}, 500);

		return () => {
			clearTimeout(debounceRef.current);
			requestRef.current++;
		};
	}, [username, onCheckUsername]);

	const isValid = !!username.trim() && !!password && !processing && !checkingUsername && (!onCheckUsername || !usernameExists);

	const handleSubmit = async (e) => {
		e.preventDefault();
		if (!isValid) return;

		setProcessing(true);
		setErrors(null);

		try {
			await onSubmit(username.trim(), password);
		} catch (err) {
			console.error(err);
			setErrors(err);
		} finally {
			setProcessing(false);
		}
	};

	const renderUsernameStatus = () => {
		if (checkingUsername) return <i className='fa fa-spinner fa-spin' />;
		if (usernameExists) return <i className='fa fa-times red' />;
		return <i className='fa fa-check green' />;
	};

	const renderButton = () => {
		let buttonClass = 'action';
		let buttonLabel = buttonText;
		let buttonIcon = '';

		if (processing) {
			buttonClass += ' processing';
			buttonLabel = 'Processing...';
			buttonIcon = 'fa-spinner fa-spin';
		}

		return (
			<button type='submit' className={buttonClass} disabled={!isValid}>
				{buttonIcon && <i className={`fa ${buttonIcon}`} />}
				{buttonLabel}
			</button>
		);
	};

	return (
		<form className='authForm' onSubmit={handleSubmit}>
			<label className='field user'>
				Username
				<input type='text' value={username} onChange={(e) => setUsername(e.target.value)} autoComplete='username' />
				{onCheckUsername && username.trim() && <div className='control'>{renderUsernameStatus()}</div>}
			</label>

			<label className='field password'>
				Password
				<input
					type={visible ? 'text' : 'password'}
					value={password}
					onChange={(e) => setPassword(e.target.value)}
					autoComplete='current-password'
				/>
				<div
					className='control'
					onClick={() => setVisible(!visible)}
					role='button'
					tabIndex={0}
					aria-label={visible ? 'Hide password' : 'Show password'}
					onKeyDown={(e) => {
						if (e.key === 'Enter' || e.key === ' ') {
							e.preventDefault();
							setVisible(!visible);
						}
					}}>
					<i className={`fa ${visible ? 'fa-eye-slash' : 'fa-eye'}`} />
				</div>
			</label>

			{errors && <div className='errors'>{errors.msg || 'Something went wrong'}</div>}

			{renderButton()}
		</form>
	);
};

export default AuthForm;
