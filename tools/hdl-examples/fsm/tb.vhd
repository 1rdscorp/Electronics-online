-- Testbench: feeds a bit stream and predicts the output
library ieee;
use ieee.std_logic_1164.all;

entity detect101_tb is
end entity detect101_tb;

architecture sim of detect101_tb is
  constant stream : std_logic_vector(0 to 15)
    := "0101101001010110";
  signal clk          : std_logic := '0';
  signal rst, x       : std_logic := '0';
  signal found        : std_logic;
  signal running      : boolean := true;
begin
  dut: entity work.detect101
    port map (clk => clk, rst => rst, x => x, found => found);

  clk <= not clk after 5 ns when running else '0';

  stimulus: process
    variable last3  : std_logic_vector(2 downto 0) := "000";
    variable errors : integer := 0;
  begin
    rst <= '1';
    wait for 20 ns;
    rst <= '0';
    for i in 0 to 15 loop
      x <= stream(i);
      wait for 10 ns;                 -- one rising edge
      last3 := last3(1 downto 0) & stream(i);
      if (found = '1') /= (last3 = "101") then
        report "FAIL: wrong output after bit "
          & integer'image(i) severity error;
        errors := errors + 1;
      end if;
    end loop;
    report "Detector test done: " & integer'image(errors)
      & " errors";
    running <= false;
    wait;
  end process;
end architecture sim;
