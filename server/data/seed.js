// server/data/seed.js

export const initialEquipment = [
  // ECE (4 items)
  {
    id: 'eq-ece-01',
    name: 'Digital Storage Oscilloscope 100MHz 2-Channel',
    department: 'ECE',
    lab: 'Signal & VLSI Lab (Room 204)',
    category: 'Testing & Measurement',
    specs: 'Tektronix TBS1102B, 100 MHz bandwidth, 2 GS/s sample rate, FFT analysis',
    quantity: 6,
    tags: ['oscilloscope', 'signals', 'circuit debugging', 'ece', 'tektronix'],
    status: 'Available',
    equivalentIds: ['eq-phy-04'],
    accessPolicy: {
      allowedDepartments: 'all',
      requiresFacultyApproval: false,
      maxHoursPerBooking: 3,
      trainingRequired: false
    }
  },
  {
    id: 'eq-ece-02',
    name: 'Xilinx Artix-7 FPGA Development Board',
    department: 'ECE',
    lab: 'Digital Systems & Embedded Lab (Room 208)',
    category: 'Embedded & FPGA',
    specs: 'Digilent Basys 3 Artix-7 XC7A35T FPGA, 33,280 logic cells, USB-JTAG, VGA out',
    quantity: 8,
    tags: ['fpga', 'verilog', 'vhdl', 'hardware design', 'xilinx'],
    status: 'Available',
    equivalentIds: [],
    accessPolicy: {
      allowedDepartments: ['ECE', 'CSE'],
      requiresFacultyApproval: false,
      maxHoursPerBooking: 2,
      trainingRequired: true
    }
  },
  {
    id: 'eq-ece-03',
    name: 'Arbitrary Function / Waveform Generator',
    department: 'ECE',
    lab: 'Signal & VLSI Lab (Room 204)',
    category: 'Testing & Measurement',
    specs: 'Rigol DG1022Z, 25 MHz max freq, 2 channels, 200 MSa/s, 14-bit vertical resolution',
    quantity: 4,
    tags: ['signal generator', 'rf', 'waveform', 'ece'],
    status: 'In Use',
    equivalentIds: [],
    accessPolicy: {
      allowedDepartments: ['ECE', 'Physics'],
      requiresFacultyApproval: false,
      maxHoursPerBooking: 2,
      trainingRequired: false
    }
  },
  {
    id: 'eq-ece-04',
    name: 'RF Microwave Spectrum Analyzer 3GHz',
    department: 'ECE',
    lab: 'Advanced Communications Lab (Room 210)',
    category: 'RF & Communication',
    specs: 'Rohde & Schwarz FPC1000, 5 kHz to 3 GHz, resolution bandwidth down to 1 Hz',
    quantity: 1, // Scarce
    tags: ['rf', 'spectrum analyzer', 'wireless', 'microwave'],
    status: 'Maintenance',
    equivalentIds: [],
    accessPolicy: {
      allowedDepartments: ['ECE'],
      requiresFacultyApproval: true,
      maxHoursPerBooking: 1,
      trainingRequired: true
    }
  },

  // CSE (4 items)
  {
    id: 'eq-cse-01',
    name: 'High-Performance GPU Deep Learning Station',
    department: 'CSE',
    lab: 'AI & Systems Research Lab (Room 401)',
    category: 'Computing & AI',
    specs: 'Dual NVIDIA RTX 4090 24GB VRAM, AMD Threadripper 32-core, 128GB DDR5 RAM, 4TB NVMe SSD',
    quantity: 1, // Scarce high-demand
    tags: ['gpu', 'ai', 'deep learning', 'pytorch', 'workstation', 'cuda'],
    status: 'Available',
    equivalentIds: [],
    accessPolicy: {
      allowedDepartments: ['CSE', 'ECE'],
      requiresFacultyApproval: true,
      maxHoursPerBooking: 2,
      trainingRequired: false
    }
  },
  {
    id: 'eq-cse-02',
    name: 'Multi-Node Edge Computing Cluster',
    department: 'CSE',
    lab: 'IoT & Edge Computing Lab (Room 405)',
    category: 'Computing & AI',
    specs: 'Cluster of 4x NVIDIA Jetson Orin Nano (8GB) with managed PoE switch & Kubernetes node setup',
    quantity: 3,
    tags: ['edge ai', 'jetson', 'robotics', 'distributed systems'],
    status: 'Available',
    equivalentIds: [],
    accessPolicy: {
      allowedDepartments: ['CSE', 'ECE'],
      requiresFacultyApproval: false,
      maxHoursPerBooking: 2,
      trainingRequired: true
    }
  },
  {
    id: 'eq-cse-03',
    name: 'IoT Prototyping Kit Suite (Raspberry Pi 5 & ESP32)',
    department: 'CSE',
    lab: 'IoT & Edge Computing Lab (Room 405)',
    category: 'Embedded & FPGA',
    specs: '10x Raspberry Pi 5 (8GB) + 15x ESP32-WROOM boards with comprehensive sensor & actuator shields',
    quantity: 15,
    tags: ['iot', 'raspberry pi', 'esp32', 'sensors', 'embedded', 'cse'],
    status: 'Available',
    equivalentIds: [],
    accessPolicy: {
      allowedDepartments: 'all',
      requiresFacultyApproval: false,
      maxHoursPerBooking: 4,
      trainingRequired: false
    }
  },
  {
    id: 'eq-cse-04',
    name: 'Spatial Computing VR/AR Rig',
    department: 'CSE',
    lab: 'Computer Graphics & Interactive Media Lab (Room 412)',
    category: 'Computing & AI',
    specs: 'Meta Quest 3 + HTC Vive Pro 2 tethered to RTX 4080 workstation with 6-DOF tracking space',
    quantity: 2,
    tags: ['vr', 'ar', 'graphics', 'metaverse', 'unity'],
    status: 'In Use',
    equivalentIds: [],
    accessPolicy: {
      allowedDepartments: 'all',
      requiresFacultyApproval: true,
      maxHoursPerBooking: 2,
      trainingRequired: false
    }
  },

  // Mechanical (4 items)
  {
    id: 'eq-me-01',
    name: 'Dual-Extruder Industrial 3D Printer',
    department: 'Mechanical',
    lab: 'Additive Manufacturing & Prototyping Lab (Room 102)',
    category: 'Fabrication & Prototyping',
    specs: 'UltiMaker S5, 330 x 240 x 300 mm build volume, dual extrusion, composite-ready print core',
    quantity: 3,
    tags: ['3d printer', 'additive manufacturing', 'rapid prototyping', 'cad', 'mechanical'],
    status: 'Available',
    equivalentIds: [],
    accessPolicy: {
      allowedDepartments: 'all',
      requiresFacultyApproval: false,
      maxHoursPerBooking: 3,
      trainingRequired: true
    }
  },
  {
    id: 'eq-me-02',
    name: 'Universal Tensile & Compression Testing Machine',
    department: 'Mechanical',
    lab: 'Materials Testing Lab (Room 106)',
    category: 'Testing & Measurement',
    specs: 'Instron 3369 Dual Column, 50 kN capacity, Bluehill software with extensometer',
    quantity: 1, // Scarce
    tags: ['materials', 'tensile test', 'stress strain', 'mechanical'],
    status: 'Available',
    equivalentIds: [],
    accessPolicy: {
      allowedDepartments: ['Mechanical', 'Physics', 'Chemistry'],
      requiresFacultyApproval: true,
      maxHoursPerBooking: 2,
      trainingRequired: true
    }
  },
  {
    id: 'eq-me-03',
    name: 'Precision Desktop CNC Milling Machine (4-Axis)',
    department: 'Mechanical',
    lab: 'Precision Machining Lab (Room 108)',
    category: 'Fabrication & Prototyping',
    specs: 'Sherline 5400 Series 4-Axis CNC mill with high-torque stepper motors & LinuxCNC controller',
    quantity: 2,
    tags: ['cnc', 'machining', 'fabrication', 'g-code', 'mechanical'],
    status: 'Maintenance',
    equivalentIds: [],
    accessPolicy: {
      allowedDepartments: ['Mechanical'],
      requiresFacultyApproval: true,
      maxHoursPerBooking: 2,
      trainingRequired: true
    }
  },
  {
    id: 'eq-me-04',
    name: 'Computerized Thermal Imaging & Heat Flow Setup',
    department: 'Mechanical',
    lab: 'Thermal & Fluid Mechanics Lab (Room 110)',
    category: 'Testing & Measurement',
    specs: 'FLIR E8-XT Inframetrics 320x240 thermal camera with convection/conduction calibration test bench',
    quantity: 2,
    tags: ['thermal', 'heat transfer', 'infrared', 'fluidics'],
    status: 'Available',
    equivalentIds: [],
    accessPolicy: {
      allowedDepartments: ['Mechanical', 'ECE', 'Physics'],
      requiresFacultyApproval: false,
      maxHoursPerBooking: 2,
      trainingRequired: false
    }
  },

  // Chemistry (4 items)
  {
    id: 'eq-chem-01',
    name: 'UV-Vis Double Beam Spectrophotometer',
    department: 'Chemistry',
    lab: 'Analytical Chemistry & Instrumentation Lab (Room 301)',
    category: 'Analytical & Chemical',
    specs: 'Shimadzu UV-1900i, wavelength range 190 to 1100 nm, 1 nm spectral bandwidth, ultra-low stray light',
    quantity: 2,
    tags: ['spectrophotometer', 'uv-vis', 'absorbance', 'spectroscopy', 'chemistry'],
    status: 'Available',
    equivalentIds: ['eq-phy-01'], // Equivalent with Physics Optical Spectrometer
    accessPolicy: {
      allowedDepartments: ['Chemistry', 'Physics'],
      requiresFacultyApproval: false,
      maxHoursPerBooking: 2,
      trainingRequired: true
    }
  },
  {
    id: 'eq-chem-02',
    name: 'FTIR Fourier Transform Infrared Spectrometer',
    department: 'Chemistry',
    lab: 'Advanced Spectroscopy Lab (Room 305)',
    category: 'Analytical & Chemical',
    specs: 'PerkinElmer Spectrum Two with Universal ATR sampling accessory, 8300 - 350 cm-1 spectral range',
    quantity: 1, // Scarce
    tags: ['ftir', 'infrared', 'organic analysis', 'functional groups', 'chemistry'],
    status: 'Available',
    equivalentIds: [],
    accessPolicy: {
      allowedDepartments: ['Chemistry'],
      requiresFacultyApproval: true,
      maxHoursPerBooking: 1,
      trainingRequired: true
    }
  },
  {
    id: 'eq-chem-03',
    name: 'Automated Rotary Vacuum Evaporator',
    department: 'Chemistry',
    lab: 'Organic Synthesis Lab (Room 309)',
    category: 'Analytical & Chemical',
    specs: 'Buchi Rotavapor R-300 with V-300 diaphragm vacuum pump and dynamic heating bath',
    quantity: 4,
    tags: ['rotovap', 'evaporation', 'synthesis', 'solvents', 'chemistry'],
    status: 'In Use',
    equivalentIds: [],
    accessPolicy: {
      allowedDepartments: ['Chemistry'],
      requiresFacultyApproval: false,
      maxHoursPerBooking: 3,
      trainingRequired: true
    }
  },
  {
    id: 'eq-chem-04',
    name: 'Precision Analytical Microbalance (0.01 mg)',
    department: 'Chemistry',
    lab: 'Analytical Chemistry & Instrumentation Lab (Room 301)',
    category: 'Testing & Measurement',
    specs: 'Mettler Toledo XPR26PC microbalance, 22g capacity, 0.001 mg readability, anti-static ionizer',
    quantity: 3,
    tags: ['microbalance', 'gravimetric', 'analytical', 'chemistry'],
    status: 'Available',
    equivalentIds: [],
    accessPolicy: {
      allowedDepartments: 'all',
      requiresFacultyApproval: false,
      maxHoursPerBooking: 2,
      trainingRequired: false
    }
  },

  // Physics (4 items)
  {
    id: 'eq-phy-01',
    name: 'High-Resolution Research Optical Spectrometer',
    department: 'Physics',
    lab: 'Photonics & Optics Lab (Room 502)',
    category: 'Analytical & Chemical',
    specs: 'Ocean Optics Maya2000 Pro back-thinned 2D FFT-CCD spectrometer, 200-1100 nm range',
    quantity: 2,
    tags: ['spectrometer', 'optics', 'photonics', 'physics', 'ccd'],
    status: 'Available',
    equivalentIds: ['eq-chem-01'], // Equivalent with Chemistry UV-Vis
    accessPolicy: {
      allowedDepartments: ['Physics', 'Chemistry'],
      requiresFacultyApproval: false,
      maxHoursPerBooking: 2,
      trainingRequired: true
    }
  },
  {
    id: 'eq-phy-02',
    name: 'Digital Hall Effect & Magnetoresistance Setup',
    department: 'Physics',
    lab: 'Condensed Matter Physics Lab (Room 506)',
    category: 'Testing & Measurement',
    specs: 'SES Instruments HE-01 with 7.5k Gauss electromagnet, digital constant current power supply & probe',
    quantity: 4,
    tags: ['hall effect', 'magnetoresistance', 'semiconductors', 'physics'],
    status: 'Available',
    equivalentIds: [],
    accessPolicy: {
      allowedDepartments: ['Physics', 'ECE'],
      requiresFacultyApproval: false,
      maxHoursPerBooking: 2,
      trainingRequired: false
    }
  },
  {
    id: 'eq-phy-03',
    name: 'Helium-Neon Laser & Fabry-Perot Interferometer Bench',
    department: 'Physics',
    lab: 'Photonics & Optics Lab (Room 502)',
    category: 'Testing & Measurement',
    specs: 'Thorlabs Fabry-Perot Interferometer with 632.8 nm stabilized He-Ne laser and optical isolation rail',
    quantity: 2,
    tags: ['laser', 'interferometer', 'optics', 'physics', 'he-ne'],
    status: 'In Use',
    equivalentIds: [],
    accessPolicy: {
      allowedDepartments: ['Physics'],
      requiresFacultyApproval: true,
      maxHoursPerBooking: 2,
      trainingRequired: true
    }
  },
  {
    id: 'eq-phy-04',
    name: 'Educational Digital Storage Oscilloscope 50MHz',
    department: 'Physics',
    lab: 'General Physics Instrumentation Lab (Room 508)',
    category: 'Testing & Measurement',
    specs: 'GW Instek GDS-1054B 50MHz 4-Channel digital oscilloscope with USB data logging',
    quantity: 5,
    tags: ['oscilloscope', 'signals', 'waveform', 'physics'],
    status: 'Available',
    equivalentIds: ['eq-ece-01'], // Equivalent with ECE Oscilloscope
    accessPolicy: {
      allowedDepartments: 'all',
      requiresFacultyApproval: false,
      maxHoursPerBooking: 3,
      trainingRequired: false
    }
  }
];

export const initialUsers = [
  // Faculty (6 users)
  {
    id: 'fac-01',
    name: 'Dr. Rajesh Sharma',
    department: 'ECE',
    lab: 'Signal & VLSI Lab (Room 204)',
    email: 'rsharma@college.edu',
    role: 'faculty',
    designation: 'Associate Professor & Lab Head'
  },
  {
    id: 'fac-02',
    name: 'Dr. Ananya Iyer',
    department: 'CSE',
    lab: 'AI & Systems Research Lab (Room 401)',
    email: 'aiyer@college.edu',
    role: 'faculty',
    designation: 'Professor & Head of CSE Lab'
  },
  {
    id: 'fac-03',
    name: 'Dr. Vikram Malhotra',
    department: 'Mechanical',
    lab: 'Additive Manufacturing & Prototyping Lab (Room 102)',
    email: 'vmalhotra@college.edu',
    role: 'faculty',
    designation: 'Associate Professor & FabLab Coordinator'
  },
  {
    id: 'fac-04',
    name: 'Dr. Sunita Deshmukh',
    department: 'Chemistry',
    lab: 'Analytical Chemistry & Instrumentation Lab (Room 301)',
    email: 'sdeshmukh@college.edu',
    role: 'faculty',
    designation: 'Head of Chemical Instrumentation'
  },
  {
    id: 'fac-05',
    name: 'Dr. Amitav Ghosh',
    department: 'Physics',
    lab: 'Photonics & Optics Lab (Room 502)',
    email: 'aghosh@college.edu',
    role: 'faculty',
    designation: 'Professor & Condensed Matter In-charge'
  },
  {
    id: 'fac-06',
    name: 'Dr. Preeti Verma',
    department: 'ECE',
    lab: 'Digital Systems & Embedded Lab (Room 208)',
    email: 'pverma@college.edu',
    role: 'faculty',
    designation: 'Assistant Professor & FPGA Coordinator'
  },

  // Students (10 users across 5 departments)
  {
    id: 'stu-01',
    name: 'Aarav Mehta',
    department: 'CSE',
    rollNo: 'CSE-2023-014',
    email: 'aarav.m@student.college.edu',
    role: 'student',
    completedTraining: ['lab-safety', 'iot-edge'],
    currentProject: 'Distributed Edge AI for Wildlife Monitoring'
  },
  {
    id: 'stu-02',
    name: 'Sneha Patel',
    department: 'ECE',
    rollNo: 'ECE-2023-088',
    email: 'sneha.p@student.college.edu',
    role: 'student',
    completedTraining: ['lab-safety', 'fpga-vhdl'],
    currentProject: 'FPGA Acceleration for Real-Time DSP Filters'
  },
  {
    id: 'stu-03',
    name: 'Rohan Gupta',
    department: 'Mechanical',
    rollNo: 'ME-2022-045',
    email: 'rohan.g@student.college.edu',
    role: 'student',
    completedTraining: ['lab-safety', 'fab-3dprint'],
    currentProject: 'Composite Drone Frame Optimization with Dual Extrusion'
  },
  {
    id: 'stu-04',
    name: 'Divya Nair',
    department: 'Chemistry',
    rollNo: 'CH-2023-019',
    email: 'divya.n@student.college.edu',
    role: 'student',
    completedTraining: ['lab-safety', 'chem-spectroscopy'],
    currentProject: 'Photocatalytic Degradation of Organic Dyes'
  },
  {
    id: 'stu-05',
    name: 'Siddharth Rao',
    department: 'Physics',
    rollNo: 'PH-2022-007',
    email: 'siddharth.r@student.college.edu',
    role: 'student',
    completedTraining: ['lab-safety', 'optics-lasers'],
    currentProject: 'Thin-Film Magnetoresistance in Perovskite Oxides'
  },
  {
    id: 'stu-06',
    name: 'Priya Krishnan',
    department: 'CSE',
    rollNo: 'CSE-2024-032',
    email: 'priya.k@student.college.edu',
    role: 'student',
    completedTraining: ['lab-safety'],
    currentProject: 'Quantized Vision Transformers for Mobile Edge'
  },
  {
    id: 'stu-07',
    name: 'Kabir Joshi',
    department: 'ECE',
    rollNo: 'ECE-2024-051',
    email: 'kabir.j@student.college.edu',
    role: 'student',
    completedTraining: ['lab-safety'],
    currentProject: 'Ultrasonic Array Beamforming Prototype'
  },
  {
    id: 'stu-08',
    name: 'Tanvi Chawla',
    department: 'Mechanical',
    rollNo: 'ME-2023-063',
    email: 'tanvi.c@student.college.edu',
    role: 'student',
    completedTraining: ['lab-safety', 'materials-tensile'],
    currentProject: 'Compliant Mechanism Actuator Characterization'
  },
  {
    id: 'stu-09',
    name: 'Arjun Sen',
    department: 'Chemistry',
    rollNo: 'CH-2024-005',
    email: 'arjun.s@student.college.edu',
    role: 'student',
    completedTraining: ['lab-safety'],
    currentProject: 'Nanoporous Carbon Aerogel for Supercapacitors'
  },
  {
    id: 'stu-10',
    name: 'Maya Deshmukh',
    department: 'Physics',
    rollNo: 'PH-2023-042',
    email: 'maya.d@student.college.edu',
    role: 'student',
    completedTraining: ['lab-safety'],
    currentProject: 'Nonlinear Optical Modulation in 2D Materials'
  },

  // Admin (1 user)
  {
    id: 'adm-01',
    name: 'Central Lab Administration',
    department: 'Academic Affairs',
    email: 'admin.labs@college.edu',
    role: 'admin',
    designation: 'Central Equipment Resource Manager'
  }
];

function getMondayOfCurrentWeek() {
  const d = new Date();
  const day = d.getDay();
  const diff = d.getDate() - day + (day === 0 ? -6 : 1);
  const monday = new Date(d.setDate(diff));
  monday.setHours(0, 0, 0, 0);
  return monday;
}

function formatDate(d) {
  const year = d.getFullYear();
  const month = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

const monday = getMondayOfCurrentWeek();
const tuesday = new Date(monday); tuesday.setDate(monday.getDate() + 1);
const wednesday = new Date(monday); wednesday.setDate(monday.getDate() + 2);
const thursday = new Date(monday); thursday.setDate(monday.getDate() + 3);
const friday = new Date(monday); friday.setDate(monday.getDate() + 4);

export const initialBookings = [
  {
    id: 'book-01',
    equipmentId: 'eq-cse-01',
    equipmentName: 'High-Performance GPU Deep Learning Station',
    department: 'CSE',
    userId: 'stu-01',
    userName: 'Aarav Mehta',
    userRole: 'student',
    projectTitle: 'Distributed Edge AI for Wildlife Monitoring',
    date: formatDate(monday),
    startTime: '10:00',
    endTime: '11:00',
    status: 'confirmed',
    createdAt: new Date().toISOString()
  },
  {
    id: 'book-02',
    equipmentId: 'eq-ece-01',
    equipmentName: 'Digital Storage Oscilloscope 100MHz 2-Channel',
    department: 'ECE',
    userId: 'stu-02',
    userName: 'Sneha Patel',
    userRole: 'student',
    projectTitle: 'FPGA Acceleration for Real-Time DSP Filters',
    date: formatDate(tuesday),
    startTime: '11:00',
    endTime: '12:00',
    status: 'confirmed',
    createdAt: new Date().toISOString()
  },
  {
    id: 'book-03',
    equipmentId: 'eq-me-01',
    equipmentName: 'Dual-Extruder Industrial 3D Printer',
    department: 'Mechanical',
    userId: 'stu-03',
    userName: 'Rohan Gupta',
    userRole: 'student',
    projectTitle: 'Composite Drone Frame Optimization with Dual Extrusion',
    date: formatDate(wednesday),
    startTime: '09:00',
    endTime: '10:00',
    status: 'confirmed',
    createdAt: new Date().toISOString()
  }
];

// Helper to calculate offset date strings
function getOffsetDate(daysOffset) {
  const d = new Date(Date.now() + daysOffset * 24 * 60 * 60 * 1000);
  return formatDate(d);
}

// 20 seeded pending requests with varied deadlines and preferred slots
export const initialRequests = [
  {
    id: 'req-01',
    projectTitle: 'Distributed Edge AI for Wildlife Monitoring',
    description: 'Training deep convolutional backbones on edge multi-camera feeds with 8-bit quantization benchmarking.',
    department: 'CSE',
    equipmentId: 'eq-cse-01', // Scarce RTX 4090
    equipmentName: 'High-Performance GPU Deep Learning Station',
    preferredSlots: [{ date: formatDate(monday), startTime: '14:00', endTime: '15:00' }],
    deadline: getOffsetDate(3), // Urgent
    studentId: 'stu-01',
    studentName: 'Aarav Mehta',
    studentEmail: 'aarav.m@student.college.edu',
    facultyId: 'fac-02',
    facultyName: 'Dr. Ananya Iyer',
    facultyComment: '',
    status: 'pending',
    createdAt: new Date(Date.now() - 3600000 * 48).toISOString()
  },
  {
    id: 'req-02',
    projectTitle: 'Real-Time Neural Style Transfer on High-End GPU',
    description: 'Generative transformer fine-tuning for interactive video styling on local compute node.',
    department: 'CSE',
    equipmentId: 'eq-cse-01', // Clashes with req-01 on scarce GPU
    equipmentName: 'High-Performance GPU Deep Learning Station',
    preferredSlots: [{ date: formatDate(monday), startTime: '14:00', endTime: '15:00' }],
    deadline: getOffsetDate(5),
    studentId: 'stu-06',
    studentName: 'Priya Krishnan',
    studentEmail: 'priya.k@student.college.edu',
    facultyId: 'fac-02',
    facultyName: 'Dr. Ananya Iyer',
    facultyComment: '',
    status: 'pending',
    createdAt: new Date(Date.now() - 3600000 * 36).toISOString()
  },
  {
    id: 'req-03',
    projectTitle: 'FPGA Acceleration for Real-Time DSP Filters',
    description: 'Hardware synthesis and clock jitter analysis for an audio beamforming DSP pipeline.',
    department: 'ECE',
    equipmentId: 'eq-ece-02',
    equipmentName: 'Xilinx Artix-7 FPGA Development Board',
    preferredSlots: [{ date: formatDate(tuesday), startTime: '10:00', endTime: '11:00' }],
    deadline: getOffsetDate(4),
    studentId: 'stu-02',
    studentName: 'Sneha Patel',
    studentEmail: 'sneha.p@student.college.edu',
    facultyId: 'fac-06',
    facultyName: 'Dr. Preeti Verma',
    facultyComment: '',
    status: 'pending',
    createdAt: new Date(Date.now() - 3600000 * 30).toISOString()
  },
  {
    id: 'req-04',
    projectTitle: 'Ultrasonic Array Signal Demodulation',
    description: 'Multi-channel waveform capture and spectral peak identification using digital storage oscilloscope.',
    department: 'ECE',
    equipmentId: 'eq-ece-01',
    equipmentName: 'Digital Storage Oscilloscope 100MHz 2-Channel',
    preferredSlots: [{ date: formatDate(tuesday), startTime: '14:00', endTime: '15:00' }],
    deadline: getOffsetDate(6),
    studentId: 'stu-07',
    studentName: 'Kabir Joshi',
    studentEmail: 'kabir.j@student.college.edu',
    facultyId: 'fac-01',
    facultyName: 'Dr. Rajesh Sharma',
    facultyComment: '',
    status: 'pending',
    createdAt: new Date(Date.now() - 3600000 * 24).toISOString()
  },
  {
    id: 'req-05',
    projectTitle: 'Aerospace Wing Spar Tensile Failure Analysis',
    description: 'Yield point and tensile modulus measurement of carbon-fiber PLA lattice components.',
    department: 'Mechanical',
    equipmentId: 'eq-me-02', // Scarce Tensile Machine
    equipmentName: 'Universal Tensile & Compression Testing Machine',
    preferredSlots: [{ date: formatDate(wednesday), startTime: '11:00', endTime: '12:00' }],
    deadline: getOffsetDate(2), // Very urgent
    studentId: 'stu-03',
    studentName: 'Rohan Gupta',
    studentEmail: 'rohan.g@student.college.edu',
    facultyId: 'fac-03',
    facultyName: 'Dr. Vikram Malhotra',
    facultyComment: '',
    status: 'pending',
    createdAt: new Date(Date.now() - 3600000 * 40).toISOString()
  },
  {
    id: 'req-06',
    projectTitle: 'Biomimetic Silicone Gripper Tensile Characterization',
    description: 'Cyclic elongation tests to determine viscoelastic hysteresis of soft robotic actuators.',
    department: 'Mechanical',
    equipmentId: 'eq-me-02', // Clashes with req-05 on scarce Tensile machine
    equipmentName: 'Universal Tensile & Compression Testing Machine',
    preferredSlots: [{ date: formatDate(wednesday), startTime: '11:00', endTime: '12:00' }],
    deadline: getOffsetDate(7),
    studentId: 'stu-08',
    studentName: 'Tanvi Chawla',
    studentEmail: 'tanvi.c@student.college.edu',
    facultyId: 'fac-03',
    facultyName: 'Dr. Vikram Malhotra',
    facultyComment: '',
    status: 'pending',
    createdAt: new Date(Date.now() - 3600000 * 20).toISOString()
  },
  {
    id: 'req-07',
    projectTitle: 'Photocatalytic Degradation of Organic Textile Effluents',
    description: 'UV-Vis absorbance spectrum tracking over 60-minute irradiation intervals for titanium dioxide nanocomposites.',
    department: 'Chemistry',
    equipmentId: 'eq-chem-01',
    equipmentName: 'UV-Vis Double Beam Spectrophotometer',
    preferredSlots: [{ date: formatDate(thursday), startTime: '10:00', endTime: '11:00' }],
    deadline: getOffsetDate(8),
    studentId: 'stu-04',
    studentName: 'Divya Nair',
    studentEmail: 'divya.n@student.college.edu',
    facultyId: 'fac-04',
    facultyName: 'Dr. Sunita Deshmukh',
    facultyComment: '',
    status: 'pending',
    createdAt: new Date(Date.now() - 3600000 * 18).toISOString()
  },
  {
    id: 'req-08',
    projectTitle: 'Nanoporous Carbon Aerogel Surface Functionalization',
    description: 'FTIR spectroscopic characterization of hydroxyl and carboxyl groups on synthesized carbon aerogels.',
    department: 'Chemistry',
    equipmentId: 'eq-chem-02', // Scarce FTIR
    equipmentName: 'FTIR Fourier Transform Infrared Spectrometer',
    preferredSlots: [{ date: formatDate(thursday), startTime: '14:00', endTime: '15:00' }],
    deadline: getOffsetDate(4),
    studentId: 'stu-09',
    studentName: 'Arjun Sen',
    studentEmail: 'arjun.s@student.college.edu',
    facultyId: 'fac-04',
    facultyName: 'Dr. Sunita Deshmukh',
    facultyComment: '',
    status: 'pending',
    createdAt: new Date(Date.now() - 3600000 * 15).toISOString()
  },
  {
    id: 'req-09',
    projectTitle: 'Thin-Film Perovskite Magnetoresistance Measurement',
    description: 'Magnetic field dependent resistivity across cryogenic temperature profiles.',
    department: 'Physics',
    equipmentId: 'eq-phy-02',
    equipmentName: 'Digital Hall Effect & Magnetoresistance Setup',
    preferredSlots: [{ date: formatDate(friday), startTime: '09:00', endTime: '10:00' }],
    deadline: getOffsetDate(9),
    studentId: 'stu-05',
    studentName: 'Siddharth Rao',
    studentEmail: 'siddharth.r@student.college.edu',
    facultyId: 'fac-05',
    facultyName: 'Dr. Amitav Ghosh',
    facultyComment: '',
    status: 'pending',
    createdAt: new Date(Date.now() - 3600000 * 12).toISOString()
  },
  {
    id: 'req-10',
    projectTitle: 'Optical Absorption in Molybdenum Disulfide Monolayers',
    description: 'High-resolution transmission and emission spectrum analysis using research optical spectrometer.',
    department: 'Physics',
    equipmentId: 'eq-phy-01',
    equipmentName: 'High-Resolution Research Optical Spectrometer',
    preferredSlots: [{ date: formatDate(friday), startTime: '13:00', endTime: '14:00' }],
    deadline: getOffsetDate(10),
    studentId: 'stu-10',
    studentName: 'Maya Deshmukh',
    studentEmail: 'maya.d@student.college.edu',
    facultyId: 'fac-05',
    facultyName: 'Dr. Amitav Ghosh',
    facultyComment: '',
    status: 'pending',
    createdAt: new Date(Date.now() - 3600000 * 10).toISOString()
  },
  {
    id: 'req-11',
    projectTitle: 'Autonomous Rover Sensor Fusion Benchmark',
    description: 'Latency profiling of LiDAR and stereo depth processing on multi-node edge cluster.',
    department: 'CSE',
    equipmentId: 'eq-cse-02',
    equipmentName: 'Multi-Node Edge Computing Cluster',
    preferredSlots: [{ date: formatDate(tuesday), startTime: '15:00', endTime: '16:00' }],
    deadline: getOffsetDate(12),
    studentId: 'stu-01',
    studentName: 'Aarav Mehta',
    studentEmail: 'aarav.m@student.college.edu',
    facultyId: 'fac-02',
    facultyName: 'Dr. Ananya Iyer',
    facultyComment: '',
    status: 'pending',
    createdAt: new Date(Date.now() - 3600000 * 8).toISOString()
  },
  {
    id: 'req-12',
    projectTitle: 'Smart Agriculture Soil Nutrient Telemetry Node',
    description: 'Field prototyping of ultra-low power ESP32 telemetry with soil moisture and NPK sensor calibration.',
    department: 'CSE',
    equipmentId: 'eq-cse-03',
    equipmentName: 'IoT Prototyping Kit Suite (Raspberry Pi 5 & ESP32)',
    preferredSlots: [{ date: formatDate(wednesday), startTime: '13:00', endTime: '14:00' }],
    deadline: getOffsetDate(15),
    studentId: 'stu-06',
    studentName: 'Priya Krishnan',
    studentEmail: 'priya.k@student.college.edu',
    facultyId: 'fac-02',
    facultyName: 'Dr. Ananya Iyer',
    facultyComment: '',
    status: 'pending',
    createdAt: new Date(Date.now() - 3600000 * 6).toISOString()
  },
  {
    id: 'req-13',
    projectTitle: '5G Microstrip Patch Antenna Radiation Pattern',
    description: 'S-parameter and harmonics measurement for 2.4GHz / 5GHz dual-band patch antenna.',
    department: 'ECE',
    equipmentId: 'eq-ece-04', // Scarce RF Analyzer
    equipmentName: 'RF Microwave Spectrum Analyzer 3GHz',
    preferredSlots: [{ date: formatDate(thursday), startTime: '11:00', endTime: '12:00' }],
    deadline: getOffsetDate(3),
    studentId: 'stu-02',
    studentName: 'Sneha Patel',
    studentEmail: 'sneha.p@student.college.edu',
    facultyId: 'fac-01',
    facultyName: 'Dr. Rajesh Sharma',
    facultyComment: '',
    status: 'pending',
    createdAt: new Date(Date.now() - 3600000 * 22).toISOString()
  },
  {
    id: 'req-14',
    projectTitle: 'Dual-Band RF Filter Attenuation Testing',
    description: 'High-frequency harmonic distortion check on bandpass filter PCB.',
    department: 'ECE',
    equipmentId: 'eq-ece-04', // Clashes with req-13 on scarce RF Analyzer
    equipmentName: 'RF Microwave Spectrum Analyzer 3GHz',
    preferredSlots: [{ date: formatDate(thursday), startTime: '11:00', endTime: '12:00' }],
    deadline: getOffsetDate(14),
    studentId: 'stu-07',
    studentName: 'Kabir Joshi',
    studentEmail: 'kabir.j@student.college.edu',
    facultyId: 'fac-01',
    facultyName: 'Dr. Rajesh Sharma',
    facultyComment: '',
    status: 'pending',
    createdAt: new Date(Date.now() - 3600000 * 4).toISOString()
  },
  {
    id: 'req-15',
    projectTitle: 'Lightweight Orthotic Brace 3D Printing',
    description: 'Porous lattice customized wrist support fabrication using dual extrusion soluble supports.',
    department: 'Mechanical',
    equipmentId: 'eq-me-01',
    equipmentName: 'Dual-Extruder Industrial 3D Printer',
    preferredSlots: [{ date: formatDate(monday), startTime: '11:00', endTime: '12:00' }],
    deadline: getOffsetDate(11),
    studentId: 'stu-03',
    studentName: 'Rohan Gupta',
    studentEmail: 'rohan.g@student.college.edu',
    facultyId: 'fac-03',
    facultyName: 'Dr. Vikram Malhotra',
    facultyComment: '',
    status: 'pending',
    createdAt: new Date(Date.now() - 3600000 * 16).toISOString()
  },
  {
    id: 'req-16',
    projectTitle: 'Micro-Turbine Heat Exchanger Thermal Mapping',
    description: 'FLIR radiometric thermal imaging to locate boundary layer hotspots in counter-flow mini-channel.',
    department: 'Mechanical',
    equipmentId: 'eq-me-04',
    equipmentName: 'Computerized Thermal Imaging & Heat Flow Setup',
    preferredSlots: [{ date: formatDate(friday), startTime: '14:00', endTime: '15:00' }],
    deadline: getOffsetDate(16),
    studentId: 'stu-08',
    studentName: 'Tanvi Chawla',
    studentEmail: 'tanvi.c@student.college.edu',
    facultyId: 'fac-03',
    facultyName: 'Dr. Vikram Malhotra',
    facultyComment: '',
    status: 'pending',
    createdAt: new Date(Date.now() - 3600000 * 14).toISOString()
  },
  {
    id: 'req-17',
    projectTitle: 'Biodegradable Polymer Solvation and Extraction',
    description: 'Low-pressure solvent recovery for bioplastic extraction from agricultural straw.',
    department: 'Chemistry',
    equipmentId: 'eq-chem-03',
    equipmentName: 'Automated Rotary Vacuum Evaporator',
    preferredSlots: [{ date: formatDate(wednesday), startTime: '14:00', endTime: '15:00' }],
    deadline: getOffsetDate(18),
    studentId: 'stu-04',
    studentName: 'Divya Nair',
    studentEmail: 'divya.n@student.college.edu',
    facultyId: 'fac-04',
    facultyName: 'Dr. Sunita Deshmukh',
    facultyComment: '',
    status: 'pending',
    createdAt: new Date(Date.now() - 3600000 * 5).toISOString()
  },
  {
    id: 'req-18',
    projectTitle: 'Precision Gravimetric Dosing for Synthesis',
    description: 'Sub-milligram stoichiometric batching of rare-earth dopants.',
    department: 'Chemistry',
    equipmentId: 'eq-chem-04',
    equipmentName: 'Precision Analytical Microbalance (0.01 mg)',
    preferredSlots: [{ date: formatDate(tuesday), startTime: '09:00', endTime: '10:00' }],
    deadline: getOffsetDate(20),
    studentId: 'stu-09',
    studentName: 'Arjun Sen',
    studentEmail: 'arjun.s@student.college.edu',
    facultyId: 'fac-04',
    facultyName: 'Dr. Sunita Deshmukh',
    facultyComment: '',
    status: 'pending',
    createdAt: new Date(Date.now() - 3600000 * 3).toISOString()
  },
  {
    id: 'req-19',
    projectTitle: 'Laser Fabry-Perot Etalon Interference Modes',
    description: 'Fine spectral resolution of stabilized He-Ne laser line for optical cavity calibration.',
    department: 'Physics',
    equipmentId: 'eq-phy-03',
    equipmentName: 'Helium-Neon Laser & Fabry-Perot Interferometer Bench',
    preferredSlots: [{ date: formatDate(thursday), startTime: '15:00', endTime: '16:00' }],
    deadline: getOffsetDate(5),
    studentId: 'stu-05',
    studentName: 'Siddharth Rao',
    studentEmail: 'siddharth.r@student.college.edu',
    facultyId: 'fac-05',
    facultyName: 'Dr. Amitav Ghosh',
    facultyComment: '',
    status: 'pending',
    createdAt: new Date(Date.now() - 3600000 * 7).toISOString()
  },
  {
    id: 'req-20',
    projectTitle: 'Acoustic Levitation Piezoelectric Driver Verification',
    description: 'Phase-aligned 40kHz signal waveform capture on physics department oscilloscope.',
    department: 'Physics',
    equipmentId: 'eq-phy-04',
    equipmentName: 'Educational Digital Storage Oscilloscope 50MHz',
    preferredSlots: [{ date: formatDate(monday), startTime: '15:00', endTime: '16:00' }],
    deadline: getOffsetDate(22),
    studentId: 'stu-10',
    studentName: 'Maya Deshmukh',
    studentEmail: 'maya.d@student.college.edu',
    facultyId: 'fac-05',
    facultyName: 'Dr. Amitav Ghosh',
    facultyComment: '',
    status: 'pending',
    createdAt: new Date(Date.now() - 3600000 * 2).toISOString()
  }
];
