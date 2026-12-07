<?php

use Illuminate\Support\Facades\Schedule;

Schedule::command('app:send-daily-crm-alerts')->dailyAt('08:00');
