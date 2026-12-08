<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

class ServiceBankAccount extends Model
{
    protected $fillable = ['user_id', 'bank_name', 'account_number', 'account_name', 'account_type'];
}
