import { SharedArray } from 'k6/data';
import { login } from '../utils/api-helpers.js';
import { options as loadOptions } from '../config/options.js';

export const options = loadOptions;

const users = new SharedArray('users', function () {
  const data = open('../data/users.csv')
    .split('\n')
    .slice(1)
    .filter((line) => line.trim() !== '');

  return data.map((line) => {
    const [user, passwd] = line.split(',');
    return { user: user.trim(), passwd: passwd.trim() };
  });
});

export default function () {
  const { user, passwd } = users[__ITER % users.length];
  login(user, passwd);
}
