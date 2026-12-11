-- Testbench: stimulus process plus an independent checker
library ieee;
use ieee.std_logic_1164.all;
use ieee.numeric_std.all;

entity counter4_tb is
end entity counter4_tb;

architecture sim of counter4_tb is
  signal clk          : std_logic := '0';
  signal rst, en      : std_logic := '0';
  signal count        : std_logic_vector(3 downto 0);
  signal running      : boolean := true;
begin
  dut: entity work.counter4
    port map (clk => clk, rst => rst, en => en, count => count);

  clk <= not clk after 5 ns when running else '0';

  stimulus: process
  begin
    rst <= '1';
    wait for 20 ns;          -- two clock edges in reset
    rst <= '0'; en <= '1';
    wait for 120 ns;         -- count for 12 cycles
    en <= '0';
    wait for 30 ns;          -- hold for 3 cycles
    en <= '1';
    wait for 80 ns;          -- 8 more: passes 15 and wraps
    running <= false;
    wait;
  end process;

  -- the checker keeps its own model of the count
  checker: process (clk)
    variable expected : integer := 0;
  begin
    if rising_edge(clk) then
      if rst = '1' then
        expected := 0;
      elsif en = '1' then
        expected := (expected + 1) mod 16;
      end if;
    elsif falling_edge(clk) then
      if to_integer(unsigned(count)) /= expected then
        report "FAIL: count is "
          & integer'image(to_integer(unsigned(count)))
          & ", expected " & integer'image(expected)
          severity error;
      end if;
    end if;
  end process;
end architecture sim;
