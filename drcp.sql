-- phpMyAdmin SQL Dump
-- version 5.2.3
-- https://www.phpmyadmin.net/
--
-- Host: 127.0.0.1
-- Generation Time: Dec 03, 2026 at 11:02 PM
-- Server version: 10.11.19-MariaDB
-- PHP Version: 8.5.13

SET SQL_MODE = "NO_AUTO_VALUE_ON_ZERO";
START TRANSACTION;
SET time_zone = "+00:00";


/*!40101 SET @OLD_CHARACTER_SET_CLIENT=@@CHARACTER_SET_CLIENT */;
/*!40101 SET @OLD_CHARACTER_SET_RESULTS=@@CHARACTER_SET_RESULTS */;
/*!40101 SET @OLD_COLLATION_CONNECTION=@@COLLATION_CONNECTION */;
/*!40101 SET NAMES utf8mb4 */;

--
-- Database: `drcp`
--

-- --------------------------------------------------------

--
-- Table structure for table `activities`
--

CREATE TABLE `activities` (
  `id` varchar(20) NOT NULL,
  `name` varchar(150) NOT NULL,
  `loc` varchar(150) NOT NULL,
  `when_text` varchar(50) NOT NULL,
  `skill` varchar(50) NOT NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;

--
-- Dumping data for table `activities`
--

INSERT INTO `activities` (`id`, `name`, `loc`, `when_text`, `skill`) VALUES
('a1', 'Food packing', 'Dhaka warehouse', 'Sat, 9:00', 'Cooking'),
('a2', 'Boat rescue support', 'Sylhet', 'Daily', 'Boat handling'),
('a3', 'Medical camp assistant', 'Patuakhali', 'Sun-Tue', 'First aid'),
('a4', 'Relief truck driver', 'Dhaka to Sunamganj', 'Fri, 6:00', 'Driving'),
('a5', 'Trauma counselling desk', 'Kurigram', 'Weekends', 'Counselling'),
('a6', 'Water purification team', 'Netrokona', 'Mon-Wed', 'First aid'),
('a7', 'Community kitchen', 'Barguna', 'Daily', 'Cooking'),
('a8', 'Supply sorting', 'Chattogram port', 'Sat-Sun', 'Driving');

-- --------------------------------------------------------

--
-- Table structure for table `alerts`
--

CREATE TABLE `alerts` (
  `id` int(11) NOT NULL,
  `text` varchar(255) NOT NULL,
  `area` varchar(150) NOT NULL,
  `time_label` varchar(50) NOT NULL,
  `urgent` tinyint(1) NOT NULL DEFAULT 0
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;

--
-- Dumping data for table `alerts`
--

INSERT INTO `alerts` (`id`, `text`, `area`, `time_label`, `urgent`) VALUES
(1, 'Cyclone warning: signal 6 for coastal districts', 'Patuakhali, Barguna', 'Today 08:30', 1),
(2, 'River levels rising above danger mark', 'Sylhet, Sunamganj', 'Yesterday 17:10', 1),
(3, 'Relief distribution points open at 10:00', 'Sylhet Sadar', 'Yesterday 09:00', 0),
(4, 'Landslide risk after heavy rain', 'Bandarban, Rangamati', 'Yesterday 06:45', 1),
(5, 'Medical camp schedule updated', 'Patuakhali', '2 days ago', 0),
(6, 'Volunteer briefing this Saturday at 9:00', 'Dhaka', '3 days ago', 0),
(7, 'Test alert from coordinator', 'Dhaka', 'Just now', 1),
(8, 'Guard test', 'Dhaka', 'Just now', 1);

-- --------------------------------------------------------

--
-- Table structure for table `campaigns`
--

CREATE TABLE `campaigns` (
  `id` varchar(20) NOT NULL,
  `name` varchar(150) NOT NULL,
  `goal` int(11) NOT NULL,
  `raised` int(11) NOT NULL DEFAULT 0,
  `description` text DEFAULT NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;

--
-- Dumping data for table `campaigns`
--

INSERT INTO `campaigns` (`id`, `name`, `goal`, `raised`, `description`) VALUES
('c1', 'Flood shelter kits', 500000, 321700, 'Tents, blankets and hygiene kits for displaced families.'),
('c2', 'Clean drinking water', 200000, 148500, 'Purification tablets and tube-well repair.'),
('c3', 'Cyclone medical camps', 350000, 90000, 'Medicine, first-aid supplies and mobile clinics.'),
('c4', 'Dry food packets', 250000, 175000, 'Rice, lentils, oil and salt for one week per family.'),
('c5', 'School and book recovery', 150000, 32000, 'Replacing books and supplies lost in floods.');

-- --------------------------------------------------------

--
-- Table structure for table `donations`
--

CREATE TABLE `donations` (
  `ref` varchar(20) NOT NULL,
  `campaign` varchar(150) NOT NULL,
  `amount` int(11) NOT NULL,
  `method` varchar(30) NOT NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;

--
-- Dumping data for table `donations`
--

INSERT INTO `donations` (`ref`, `campaign`, `amount`, `method`) VALUES
('TX-7001', 'Flood shelter kits', 5000, 'bKash'),
('TX-7002', 'Clean drinking water', 1500, 'Nagad'),
('TX-7003', 'Dry food packets', 10000, 'Card'),
('TX-7004', 'Cyclone medical camps', 2500, 'bKash'),
('TX-7005', 'Flood shelter kits', 500, 'bKash'),
('TX-7006', 'Flood shelter kits', 500, 'bKash'),
('TX-7007', 'Flood shelter kits', 500, 'bKash'),
('TX-7008', 'Clean drinking water', 500, 'bKash'),
('TX-7009', 'Flood shelter kits', 200, 'bKash');

-- --------------------------------------------------------

--
-- Table structure for table `help_requests`
--

CREATE TABLE `help_requests` (
  `id` varchar(20) NOT NULL,
  `needs` varchar(255) NOT NULL,
  `loc` varchar(150) NOT NULL,
  `urg` varchar(30) NOT NULL,
  `st` tinyint(4) NOT NULL DEFAULT 0
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;

--
-- Dumping data for table `help_requests`
--

INSERT INTO `help_requests` (`id`, `needs`, `loc`, `urg`, `st`) VALUES
('HR-2001', 'Water, Medical', 'Companiganj, Sylhet', 'Urgent', 0),
('HR-2002', 'Rescue', 'Amtali, Barguna', 'Life-threatening', 1),
('HR-2003', 'Food, Shelter', 'Sunamganj Sadar', 'Urgent', 2),
('HR-2004', 'Food', 'Kurigram Char area', 'Normal', 0),
('HR-2005', 'Shelter, Water', 'Korail slum, Dhaka', 'Normal', 3),
('HR-2006', 'Medical', 'Kaptai, Rangamati', 'Urgent', 1),
('HR-2007', 'Food, Water, Shelter', 'Durgapur, Netrokona', 'Normal', 0),
('HR-2008', 'Rescue, Medical', 'Patuakhali coast', 'Life-threatening', 2),
('HR-2009', 'Food, Water', 'Naogaon', 'Normal', 0),
('HR-2010', 'Food, Water', 'khulan', 'Normal', 0),
('HR-2011', 'Food', 'dhaka', 'Normal', 1),
('HR-2012', 'Food', 'jolma', 'Normal', 0);

-- --------------------------------------------------------

--
-- Table structure for table `reports`
--

CREATE TABLE `reports` (
  `id` varchar(20) NOT NULL,
  `type` varchar(50) NOT NULL,
  `loc` varchar(150) NOT NULL,
  `sev` varchar(20) NOT NULL,
  `description` text DEFAULT NULL,
  `st` tinyint(4) NOT NULL DEFAULT 0
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;

--
-- Dumping data for table `reports`
--

INSERT INTO `reports` (`id`, `type`, `loc`, `sev`, `description`, `st`) VALUES
('DR-1001', 'Flood', 'Sylhet Sadar', 'High', NULL, 1),
('DR-1002', 'Cyclone', 'Patuakhali coast', 'Critical', NULL, 1),
('DR-1003', 'Landslide', 'Bandarban Sadar', 'Medium', NULL, 0),
('DR-1004', 'Flood', 'Sunamganj Sadar', 'High', NULL, 2),
('DR-1005', 'Fire', 'Korail slum, Dhaka', 'High', NULL, 3),
('DR-1006', 'Flood', 'Kurigram Char area', 'Critical', NULL, 1),
('DR-1007', 'Cyclone', 'Barguna Amtali', 'High', NULL, 0),
('DR-1008', 'Landslide', 'Rangamati Kaptai', 'Medium', NULL, 1),
('DR-1009', 'Earthquake', 'Chattogram Pahartali', 'Low', NULL, 3),
('DR-1010', 'Flood', 'Netrokona Durgapur', 'Medium', NULL, 0),
('DR-1011', 'Fire', 'Rajshahi, Manda', 'Low', NULL, 0),
('DR-1012', 'Flood', 'Rajshahi,', 'High', NULL, 0),
('DR-1013', 'Flood', 'Test Road', 'Medium', 'Water is rising near the school', 0);

-- --------------------------------------------------------

--
-- Table structure for table `users`
--

CREATE TABLE `users` (
  `id` int(11) NOT NULL,
  `name` varchar(100) NOT NULL,
  `email` varchar(150) DEFAULT NULL,
  `password_hash` varchar(255) DEFAULT NULL,
  `role` varchar(50) NOT NULL,
  `skills` varchar(255) DEFAULT NULL,
  `active` tinyint(1) NOT NULL DEFAULT 1
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;

--
-- Dumping data for table `users`
--

INSERT INTO `users` (`id`, `name`, `email`, `password_hash`, `role`, `skills`, `active`) VALUES
(1, 'Nusrat Jahan', NULL, NULL, 'Volunteer', NULL, 1),
(2, 'Rafiq Ahmed', NULL, NULL, 'Donor', NULL, 1),
(3, 'Tania Akter', NULL, NULL, 'Relief coordinator', NULL, 1),
(4, 'Mahmud Hasan', NULL, NULL, 'Administrator', NULL, 1),
(5, 'Sadia Islam', NULL, NULL, 'Affected person', NULL, 1),
(6, 'Imran Hossain', NULL, NULL, 'Volunteer', NULL, 1),
(7, 'Farhana Yasmin', NULL, NULL, 'Donor', NULL, 1),
(8, 'Kamal Uddin', NULL, NULL, 'Affected person', NULL, 0),
(9, 'Shirin Sultana', NULL, NULL, 'Relief coordinator', NULL, 1),
(10, 'Arif Chowdhury', NULL, NULL, 'Volunteer', NULL, 1),
(11, 'test user', 'test1@example.com', '$2b$10$xrXqwluVN9SKgZcF/3oEhuLq/71UPlFHVrbmLya3dHHDslOj9pJNC', 'Affected person', NULL, 1),
(12, 'Coordinator One', 'coordinator1@example.com', '$2b$10$PaKAvs1tIXMY6gzAqpu4Muyjke8pwsWjheg1rYvBfPd5k8BoqlCsW', 'Relief coordinator', 'First aid, Driving', 1);

-- --------------------------------------------------------

--
-- Table structure for table `user_activities`
--

CREATE TABLE `user_activities` (
  `user_id` int(11) NOT NULL,
  `activity_id` varchar(20) NOT NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;

--
-- Dumping data for table `user_activities`
--

INSERT INTO `user_activities` (`user_id`, `activity_id`) VALUES
(12, 'a1');

--
-- Indexes for dumped tables
--

--
-- Indexes for table `activities`
--
ALTER TABLE `activities`
  ADD PRIMARY KEY (`id`);

--
-- Indexes for table `alerts`
--
ALTER TABLE `alerts`
  ADD PRIMARY KEY (`id`);

--
-- Indexes for table `campaigns`
--
ALTER TABLE `campaigns`
  ADD PRIMARY KEY (`id`);

--
-- Indexes for table `donations`
--
ALTER TABLE `donations`
  ADD PRIMARY KEY (`ref`);

--
-- Indexes for table `help_requests`
--
ALTER TABLE `help_requests`
  ADD PRIMARY KEY (`id`);

--
-- Indexes for table `reports`
--
ALTER TABLE `reports`
  ADD PRIMARY KEY (`id`);

--
-- Indexes for table `users`
--
ALTER TABLE `users`
  ADD PRIMARY KEY (`id`),
  ADD UNIQUE KEY `email` (`email`);

--
-- Indexes for table `user_activities`
--
ALTER TABLE `user_activities`
  ADD PRIMARY KEY (`user_id`,`activity_id`);

--
-- AUTO_INCREMENT for dumped tables
--

--
-- AUTO_INCREMENT for table `alerts`
--
ALTER TABLE `alerts`
  MODIFY `id` int(11) NOT NULL AUTO_INCREMENT, AUTO_INCREMENT=9;

--
-- AUTO_INCREMENT for table `users`
--
ALTER TABLE `users`
  MODIFY `id` int(11) NOT NULL AUTO_INCREMENT, AUTO_INCREMENT=13;
COMMIT;

/*!40101 SET CHARACTER_SET_CLIENT=@OLD_CHARACTER_SET_CLIENT */;
/*!40101 SET CHARACTER_SET_RESULTS=@OLD_CHARACTER_SET_RESULTS */;
/*!40101 SET COLLATION_CONNECTION=@OLD_COLLATION_CONNECTION */;
