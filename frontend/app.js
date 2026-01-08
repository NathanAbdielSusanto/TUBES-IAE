document.addEventListener('DOMContentLoaded', () => {
    const API_URL = 'http://127.0.0.1:8000';
    let authToken = localStorage.getItem('authToken');
    let userRole = localStorage.getItem('userRole');
    let userEmail = localStorage.getItem('userEmail');

    // Show/Hide Login and Register Forms
    const showRegisterBtn = document.getElementById('showRegister');
    if (showRegisterBtn) {
        showRegisterBtn.addEventListener('click', (e) => {
            e.preventDefault();
            document.getElementById('loginForm').style.display = 'none';
            document.getElementById('registerForm').style.display = 'block';
        });
    }

    const showLoginBtn = document.getElementById('showLogin');
    if (showLoginBtn) {
        showLoginBtn.addEventListener('click', (e) => {
            e.preventDefault();
            document.getElementById('registerForm').style.display = 'none';
            document.getElementById('loginForm').style.display = 'block';
        });
    }

    // Register
    const registerForm = document.getElementById('registerForm');
    if (registerForm) {
        registerForm.addEventListener('submit', async (e) => {
            e.preventDefault();

            const userData = {
                email: document.getElementById('registerEmail').value,
                full_name: document.getElementById('registerName').value,
                password: document.getElementById('registerPassword').value,
                role: document.getElementById('registerRole').value
            };

            try {
                const response = await fetch(`${API_URL}/auth/register`, {
                    method: 'POST',
                    headers: {
                        'Content-Type': 'application/json',
                    },
                    body: JSON.stringify(userData)
                });

                if (response.ok) {
                    alert('Registration successful! Please login.');
                    document.getElementById('showLogin').click();
                    registerForm.reset();
                } else {
                    let errorMessage = 'Registration failed';
                    try {
                        const error = await response.json();
                        errorMessage += ': ' + (error.detail || JSON.stringify(error));
                    } catch (e) {
                        errorMessage += ' (Status: ' + response.status + ')';
                    }
                    alert(errorMessage);
                }
            } catch (error) {
                console.error('Registration Error:', error);
                alert('Connection Error: Failed to connect to server. Please ensure the backend is running.');
            }
        });
    }

    // Login
    const loginForm = document.getElementById('loginForm');
    if (loginForm) {
        loginForm.addEventListener('submit', async (e) => {
            e.preventDefault();

            const formData = new URLSearchParams();
            formData.append('username', document.getElementById('loginEmail').value);
            formData.append('password', document.getElementById('loginPassword').value);

            try {
                const response = await fetch(`${API_URL}/auth/token`, {
                    method: 'POST',
                    headers: {
                        'Content-Type': 'application/x-www-form-urlencoded',
                    },
                    body: formData
                });

                if (response.ok) {
                    const data = await response.json();
                    authToken = data.access_token;
                    userRole = data.role;

                    localStorage.setItem('authToken', authToken);
                    localStorage.setItem('userRole', userRole);
                    localStorage.setItem('userEmail', document.getElementById('loginEmail').value);

                    showDashboard();
                } else {
                    alert('Login failed! Please check your credentials.');
                }
            } catch (error) {
                alert('Error: ' + error.message);
            }
        });
    }

    // Logout
    const logoutBtn = document.getElementById('logoutBtn');
    if (logoutBtn) {
        logoutBtn.addEventListener('click', () => {
            localStorage.removeItem('authToken');
            localStorage.removeItem('userRole');
            localStorage.removeItem('userEmail');
            location.reload();
        });
    }

    // Show Dashboard
    function showDashboard() {
        const loginPage = document.getElementById('loginPage');
        const dashboardPage = document.getElementById('dashboardPage');

        if (loginPage) loginPage.style.display = 'none';
        if (dashboardPage) dashboardPage.style.display = 'block';

        const userNameEl = document.getElementById('userName');
        if (userNameEl) userNameEl.textContent = localStorage.getItem('userEmail');

        loadDashboardData();
    }

    // Check if already logged in
    if (authToken) {
        showDashboard();
    }

    // Check Permissions
    function checkPermissions() {
        const isAdmin = userRole === 'admin';

        // Add Buttons
        const addPatientBtn = document.querySelector('[data-bs-target="#addPatientModal"]');
        if (addPatientBtn) addPatientBtn.style.display = isAdmin ? 'block' : 'none';

        const addDoctorBtn = document.querySelector('[data-bs-target="#addDoctorModal"]');
        if (addDoctorBtn) addDoctorBtn.style.display = isAdmin ? 'block' : 'none';
    }

    // Load Dashboard Data
    async function loadDashboardData() {
        checkPermissions();
        try {
            // Load patients count
            const patientsResponse = await fetch(`${API_URL}/patients/patients`, {
                headers: {
                    'Authorization': `Bearer ${authToken}`
                }
            });
            if (patientsResponse.ok) {
                const patients = await patientsResponse.json();
                const totalPatients = document.getElementById('totalPatients');
                if (totalPatients) totalPatients.textContent = patients.length;
            }

            // Load doctors count
            const doctorsResponse = await fetch(`${API_URL}/doctors/doctors`, {
                headers: {
                    'Authorization': `Bearer ${authToken}`
                }
            });
            if (doctorsResponse.ok) {
                const doctors = await doctorsResponse.json();
                const totalDoctors = document.getElementById('totalDoctors');
                if (totalDoctors) totalDoctors.textContent = doctors.length;
            }
        } catch (error) {
            console.error('Error loading dashboard data:', error);
        }
    }

    // Navigation
    window.navigateToPage = function (page) {
        // Refresh role from storage just in case
        userRole = localStorage.getItem('userRole');

        // Update active link
        document.querySelectorAll('.nav-link').forEach(l => l.classList.remove('active'));
        const activeLink = document.querySelector(`.nav-link[data-page="${page}"]`);
        if (activeLink) activeLink.classList.add('active');

        // Show content
        const contentArea = document.getElementById('contentArea');
        if (contentArea) {
            Array.from(contentArea.children).forEach(div => div.style.display = 'none');
        }

        if (page === 'dashboard') {
            const content = document.getElementById('dashboardContent');
            if (content) content.style.display = 'block';
            checkPermissions();
        } else if (page === 'patients') {
            const content = document.getElementById('patientsContent');
            if (content) content.style.display = 'block';
            loadPatients(); // loadPatients also uses userRole to hide table buttons
            checkPermissions(); // Hides the "Add Patient" button
        } else if (page === 'doctors') {
            const content = document.getElementById('doctorsContent');
            if (content) content.style.display = 'block';
            loadDoctors(); // loadDoctors also uses userRole to hide table buttons
            checkPermissions(); // Hides the "Add Doctor" button
        }
    };

    document.querySelectorAll('.nav-link[data-page]').forEach(link => {
        link.addEventListener('click', (e) => {
            e.preventDefault();
            const page = e.currentTarget.getAttribute('data-page');
            navigateToPage(page);
        });
    });

    // ========== PATIENTS ==========

    async function loadPatients() {
        userRole = localStorage.getItem('userRole'); // Ensure role is fresh
        try {
            const response = await fetch(`${API_URL}/patients/patients`, {
                headers: {
                    'Authorization': `Bearer ${authToken}`
                }
            });

            if (response.ok) {
                const patients = await response.json();
                const table = document.getElementById('patientsTable');
                if (table) {
                    const tbody = table.querySelector('tbody');
                    if (tbody) {
                        tbody.innerHTML = '';
                        patients.forEach(patient => {
                            let actionButtons = `
                                <button class="btn btn-sm btn-info" onclick="viewPatient(${patient.patient_id})">
                                    <i class="fas fa-eye"></i>
                                </button>
                            `;

                            if (userRole === 'admin') {
                                actionButtons += `
                                    <button class="btn btn-sm btn-warning" onclick="editPatient(${patient.patient_id})">
                                        <i class="fas fa-edit"></i>
                                    </button>
                                    <button class="btn btn-sm btn-danger" onclick="deletePatient(${patient.patient_id})">
                                        <i class="fas fa-trash"></i>
                                    </button>
                                `;
                            }

                            const row = `
                                <tr>
                                    <td>${patient.patient_id}</td>
                                    <td>${patient.name}</td>
                                    <td>${patient.email}</td>
                                    <td>${patient.phone_number}</td>
                                    <td>${patient.gender}</td>
                                    <td>${patient.address}</td>
                                    <td>${actionButtons}</td>
                                </tr>
                            `;
                            tbody.innerHTML += row;
                        });
                    }
                }
            }
        } catch (error) {
            console.error('Error loading patients:', error);
        }
    }

    const addPatientForm = document.getElementById('addPatientForm');
    if (addPatientForm) {
        addPatientForm.addEventListener('submit', async (e) => {
            e.preventDefault();

            const patientData = {
                name: document.getElementById('patientName').value,
                email: document.getElementById('patientEmail').value,
                phone_number: document.getElementById('patientPhone').value,
                gender: document.getElementById('patientGender').value,
                address: document.getElementById('patientAddress').value
            };

            try {
                const response = await fetch(`${API_URL}/patients/patients`, {
                    method: 'POST',
                    headers: {
                        'Content-Type': 'application/json',
                        'Authorization': `Bearer ${authToken}`
                    },
                    body: JSON.stringify(patientData)
                });

                if (response.ok) {
                    alert('Patient added successfully!');
                    addPatientForm.reset();
                    const modalEl = document.getElementById('addPatientModal');
                    if (modalEl) {
                        const modal = bootstrap.Modal.getInstance(modalEl);
                        if (modal) modal.hide();
                    }
                    loadPatients();
                    loadDashboardData();
                } else {
                    let errorMessage = 'Failed to add patient!';
                    try {
                        const error = await response.json();
                        if (error.detail) {
                            errorMessage += '\n' + (typeof error.detail === 'string' ? error.detail : JSON.stringify(error.detail));
                        }
                    } catch (e) { }
                    alert(errorMessage);
                }
            } catch (error) {
                alert('Error: ' + error.message);
            }
        });
    }

    // Edit Patient Logic
    const editPatientForm = document.getElementById('editPatientForm');
    if (editPatientForm) {
        editPatientForm.addEventListener('submit', async (e) => {
            e.preventDefault();
            const patientId = document.getElementById('editPatientId').value;
            const patientData = {
                name: document.getElementById('editPatientName').value,
                email: document.getElementById('editPatientEmail').value,
                phone_number: document.getElementById('editPatientPhone').value,
                gender: document.getElementById('editPatientGender').value,
                address: document.getElementById('editPatientAddress').value
            };

            try {
                const response = await fetch(`${API_URL}/patients/patients/${patientId}`, {
                    method: 'PUT',
                    headers: {
                        'Content-Type': 'application/json',
                        'Authorization': `Bearer ${authToken}`
                    },
                    body: JSON.stringify(patientData)
                });

                if (response.ok) {
                    alert('Patient updated successfully!');
                    const modalEl = document.getElementById('editPatientModal');
                    if (modalEl) {
                        const modal = bootstrap.Modal.getInstance(modalEl);
                        if (modal) modal.hide();
                    }
                    loadPatients();
                } else {
                    alert('Failed to update patient!');
                }
            } catch (error) {
                alert('Error: ' + error.message);
            }
        });
    }

    window.editPatient = async function (patientId) {
        try {
            const response = await fetch(`${API_URL}/patients/patients/${patientId}`, {
                headers: { 'Authorization': `Bearer ${authToken}` }
            });
            if (response.ok) {
                const patient = await response.json();
                document.getElementById('editPatientId').value = patient.patient_id;
                document.getElementById('editPatientName').value = patient.name;
                document.getElementById('editPatientEmail').value = patient.email;
                document.getElementById('editPatientPhone').value = patient.phone_number;
                document.getElementById('editPatientGender').value = patient.gender;
                document.getElementById('editPatientAddress').value = patient.address;

                const modal = new bootstrap.Modal(document.getElementById('editPatientModal'));
                modal.show();
            }
        } catch (error) {
            console.error('Error fetching patient details:', error);
        }
    };

    window.deletePatient = async function (patientId) {
        if (!confirm('Are you sure you want to delete this patient?')) return;

        try {
            const response = await fetch(`${API_URL}/patients/patients/${patientId}`, {
                method: 'DELETE',
                headers: {
                    'Authorization': `Bearer ${authToken}`
                }
            });

            if (response.ok) {
                alert('Patient deleted successfully!');
                loadPatients();
                loadDashboardData();
            } else {
                alert('Failed to delete patient!');
            }
        } catch (error) {
            alert('Error: ' + error.message);
        }
    };

    window.viewPatient = async function (patientId) {
        try {
            const response = await fetch(`${API_URL}/patients/patients/${patientId}`, {
                headers: { 'Authorization': `Bearer ${authToken}` }
            });
            if (response.ok) {
                const patient = await response.json();
                const content = `
                    <p><strong>ID:</strong> ${patient.patient_id}</p>
                    <p><strong>Name:</strong> ${patient.name}</p>
                    <p><strong>Email:</strong> ${patient.email}</p>
                    <p><strong>Phone:</strong> ${patient.phone_number}</p>
                    <p><strong>Gender:</strong> ${patient.gender}</p>
                    <p><strong>Address:</strong> ${patient.address}</p>
                `;
                document.getElementById('viewPatientContent').innerHTML = content;
                const modal = new bootstrap.Modal(document.getElementById('viewPatientModal'));
                modal.show();
            }
        } catch (error) {
            console.error('Error fetching patient details:', error);
        }
    };

    // ========== DOCTORS ==========

    async function loadDoctors() {
        userRole = localStorage.getItem('userRole'); // Ensure role is fresh
        try {
            const response = await fetch(`${API_URL}/doctors/doctors`, {
                headers: {
                    'Authorization': `Bearer ${authToken}`
                }
            });

            if (response.ok) {
                const doctors = await response.json();
                const table = document.getElementById('doctorsTable');
                if (table) {
                    const tbody = table.querySelector('tbody');
                    if (tbody) {
                        tbody.innerHTML = '';

                        doctors.forEach(doctor => {
                            let actionButtons = `
                                <button class="btn btn-sm btn-info" onclick="viewDoctor(${doctor.doctor_id})">
                                    <i class="fas fa-eye"></i>
                                </button>
                            `;

                            if (userRole === 'admin') {
                                actionButtons += `
                                    <button class="btn btn-sm btn-warning" onclick="editDoctor(${doctor.doctor_id})">
                                        <i class="fas fa-edit"></i>
                                    </button>
                                    <button class="btn btn-sm btn-danger" onclick="deleteDoctor(${doctor.doctor_id})">
                                        <i class="fas fa-trash"></i>
                                    </button>
                                `;
                            }

                            const row = `
                                <tr>
                                    <td>${doctor.doctor_id}</td>
                                    <td>${doctor.name}</td>
                                    <td>${doctor.specialization}</td>
                                    <td>${doctor.email}</td>
                                    <td>${doctor.phone_number}</td>
                                    <td>${doctor.license_number}</td>
                                    <td>${actionButtons}</td>
                                </tr>
                            `;
                            tbody.innerHTML += row;
                        });
                    }
                }
            }
        } catch (error) {
            console.error('Error loading doctors:', error);
        }
    }

    const addDoctorForm = document.getElementById('addDoctorForm');
    if (addDoctorForm) {
        addDoctorForm.addEventListener('submit', async (e) => {
            e.preventDefault();

            const doctorData = {
                name: document.getElementById('doctorName').value,
                specialization: document.getElementById('doctorSpecialization').value,
                email: document.getElementById('doctorEmail').value,
                phone_number: document.getElementById('doctorPhone').value,
                license_number: document.getElementById('doctorLicense').value
            };

            try {
                const response = await fetch(`${API_URL}/doctors/doctors`, {
                    method: 'POST',
                    headers: {
                        'Content-Type': 'application/json',
                        'Authorization': `Bearer ${authToken}`
                    },
                    body: JSON.stringify(doctorData)
                });

                if (response.ok) {
                    alert('Doctor added successfully!');
                    addDoctorForm.reset();
                    const modalEl = document.getElementById('addDoctorModal');
                    if (modalEl) {
                        const modal = bootstrap.Modal.getInstance(modalEl);
                        if (modal) modal.hide();
                    }
                    loadDoctors();
                    loadDashboardData();
                } else {
                    let errorMessage = 'Failed to add doctor!';
                    try {
                        const error = await response.json();
                        if (error.detail) {
                            errorMessage += '\n' + (typeof error.detail === 'string' ? error.detail : JSON.stringify(error.detail));
                        }
                    } catch (e) { }
                    alert(errorMessage);
                }
            } catch (error) {
                alert('Error: ' + error.message);
            }
        });
    }

    // Edit Doctor Logic
    const editDoctorForm = document.getElementById('editDoctorForm');
    if (editDoctorForm) {
        editDoctorForm.addEventListener('submit', async (e) => {
            e.preventDefault();
            const doctorId = document.getElementById('editDoctorId').value;
            const doctorData = {
                name: document.getElementById('editDoctorName').value,
                specialization: document.getElementById('editDoctorSpecialization').value,
                email: document.getElementById('editDoctorEmail').value,
                phone_number: document.getElementById('editDoctorPhone').value,
                license_number: document.getElementById('editDoctorLicense').value
            };

            try {
                const response = await fetch(`${API_URL}/doctors/doctors/${doctorId}`, {
                    method: 'PUT',
                    headers: {
                        'Content-Type': 'application/json',
                        'Authorization': `Bearer ${authToken}`
                    },
                    body: JSON.stringify(doctorData)
                });

                if (response.ok) {
                    alert('Doctor updated successfully!');
                    const modalEl = document.getElementById('editDoctorModal');
                    if (modalEl) {
                        const modal = bootstrap.Modal.getInstance(modalEl);
                        if (modal) modal.hide();
                    }
                    loadDoctors();
                } else {
                    alert('Failed to update doctor!');
                }
            } catch (error) {
                alert('Error: ' + error.message);
            }
        });
    }

    window.editDoctor = async function (doctorId) {
        try {
            const response = await fetch(`${API_URL}/doctors/doctors/${doctorId}`, {
                headers: { 'Authorization': `Bearer ${authToken}` }
            });
            if (response.ok) {
                const doctor = await response.json();
                document.getElementById('editDoctorId').value = doctor.doctor_id;
                document.getElementById('editDoctorName').value = doctor.name;
                document.getElementById('editDoctorSpecialization').value = doctor.specialization;
                document.getElementById('editDoctorEmail').value = doctor.email;
                document.getElementById('editDoctorPhone').value = doctor.phone_number;
                document.getElementById('editDoctorLicense').value = doctor.license_number;

                const modal = new bootstrap.Modal(document.getElementById('editDoctorModal'));
                modal.show();
            }
        } catch (error) {
            console.error('Error fetching doctor details:', error);
        }
    };

    window.deleteDoctor = async function (doctorId) {
        if (!confirm('Are you sure you want to delete this doctor?')) return;

        try {
            const response = await fetch(`${API_URL}/doctors/doctors/${doctorId}`, {
                method: 'DELETE',
                headers: {
                    'Authorization': `Bearer ${authToken}`
                }
            });

            if (response.ok) {
                alert('Doctor deleted successfully!');
                loadDoctors();
                loadDashboardData();
            } else {
                alert('Failed to delete doctor!');
            }
        } catch (error) {
            alert('Error: ' + error.message);
        }
    };

    window.viewDoctor = async function (doctorId) {
        try {
            const response = await fetch(`${API_URL}/doctors/doctors/${doctorId}`, {
                headers: { 'Authorization': `Bearer ${authToken}` }
            });
            if (response.ok) {
                const doctor = await response.json();
                const content = `
                    <p><strong>ID:</strong> ${doctor.doctor_id}</p>
                    <p><strong>Name:</strong> ${doctor.name}</p>
                    <p><strong>Specialization:</strong> ${doctor.specialization}</p>
                    <p><strong>Email:</strong> ${doctor.email}</p>
                    <p><strong>Phone:</strong> ${doctor.phone_number}</p>
                    <p><strong>License:</strong> ${doctor.license_number}</p>
                `;
                document.getElementById('viewDoctorContent').innerHTML = content;
                const modal = new bootstrap.Modal(document.getElementById('viewDoctorModal'));
                modal.show();
            }
        } catch (error) {
            console.error('Error fetching doctor details:', error);
        }
    };

});



